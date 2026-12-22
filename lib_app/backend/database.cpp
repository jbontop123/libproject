#include "database.h"
#include <algorithm>

// Keep database details in the backend; give the user useful, safe messages.
static void databaseError(unsigned int number) {
    switch (number) {
    case 1045: throw AppError("ER_ACCESS_DENIED_ERROR", "MySQL rejected the username or password. Check database.local.json.");
    case 1049: throw AppError("ER_BAD_DB_ERROR", "The configured MySQL database does not exist.");
    case 1054: case 1146: throw AppError("SCHEMA_ERROR", "The database tables do not match the library schema.");
    case 1062: throw AppError("ER_DUP_ENTRY", "A record with these details already exists. Member emails must be unique.");
    case 1451: throw AppError("ER_ROW_IS_REFERENCED_2", "This record has loan history and cannot be deleted.");
    case 1452: throw AppError("ER_NO_REFERENCED_ROW_2", "A selected book, member, or loan no longer exists. Refresh and try again.");
    case 1205: case 1213: throw AppError("TRANSACTION_BUSY", "Another transaction changed these records. Please try again.");
    case 2002: case 2003: case 2006: case 2013: throw AppError("CONNECTION_ERROR", "Cannot reach MySQL. Check the service and connection settings.");
    default: throw AppError("MYSQL_" + std::to_string(number), "The database operation failed. Check the connection and table constraints.");
    }
}

Database::Database(const Json& config) {
    // Same initialization and connection calls as your original C++ file.
    conn.reset(mysql_init(nullptr));
    if (!conn) throw AppError("DATABASE_ERROR", "MySQL initialization failed.");
    unsigned int timeout = 5;
    mysql_options(conn.get(), MYSQL_OPT_CONNECT_TIMEOUT, &timeout);
    mysql_options(conn.get(), MYSQL_OPT_READ_TIMEOUT, &timeout);
    mysql_options(conn.get(), MYSQL_OPT_WRITE_TIMEOUT, &timeout);
    mysql_options(conn.get(), MYSQL_SET_CHARSET_NAME, "utf8mb4");
    const auto host = config.at("host").get<std::string>();
    const auto user = config.at("user").get<std::string>();
    const auto password = config.at("password").get<std::string>();
    const auto name = config.at("database").get<std::string>();
    if (!mysql_real_connect(conn.get(), host.c_str(), user.c_str(), password.c_str(),
                            name.c_str(), config.at("port").get<unsigned int>(), nullptr,
                            CLIENT_FOUND_ROWS))
        databaseError(mysql_errno(conn.get()));
    query("SET SESSION innodb_lock_wait_timeout = 5");
}

Database::~Database() {
    // If anything threw before commit(), roll back the complete operation.
    if (inTransaction) mysql_rollback(conn.get());
    // The unique_ptr then calls mysql_close(), even when an error occurred.
}

void Database::begin(bool readOnly) {
    // MySQL does not prepare transaction-control statements. These fixed strings
    // contain no user values; every query with user input still binds parameters.
    if (mysql_query(conn.get(), readOnly ? "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ"
                                         : "SET TRANSACTION ISOLATION LEVEL READ COMMITTED"))
        databaseError(mysql_errno(conn.get()));
    if (mysql_query(conn.get(), "START TRANSACTION")) databaseError(mysql_errno(conn.get()));
    inTransaction = true;
}
void Database::commit() {
    if (mysql_commit(conn.get())) databaseError(mysql_errno(conn.get()));
    inTransaction = false;
}

QueryResult Database::query(const std::string& sql, const std::vector<Json>& values) {
    // Your prepare -> bindBook -> execute pattern, generalized for every operation.
    std::unique_ptr<MYSQL_STMT, decltype(&mysql_stmt_close)> stmt(
        mysql_stmt_init(conn.get()), mysql_stmt_close);
    if (!stmt) throw AppError("DATABASE_ERROR", "Could not create a prepared statement.");
    auto check = [&](int failed) { if (failed) databaseError(mysql_stmt_errno(stmt.get())); };
    check(mysql_stmt_prepare(stmt.get(), sql.c_str(), static_cast<unsigned long>(sql.size())));
    if (mysql_stmt_param_count(stmt.get()) != values.size())
        throw AppError("DATABASE_ERROR", "Incorrect number of query parameters.");

    // The buffers must stay alive until mysql_stmt_execute finishes.
    std::vector<std::string> text(values.size());
    std::vector<unsigned long> lengths(values.size());
    std::vector<MYSQL_BIND> bindings(values.size());
    for (size_t i = 0; i < values.size(); ++i) {
        if (values[i].is_null()) { bindings[i].buffer_type = MYSQL_TYPE_NULL; continue; }
        text[i] = values[i].is_string() ? values[i].get<std::string>() : values[i].dump();
        lengths[i] = static_cast<unsigned long>(text[i].size());
        bindings[i].buffer_type = MYSQL_TYPE_STRING;
        bindings[i].buffer = text[i].data();
        bindings[i].buffer_length = lengths[i];
        bindings[i].length = &lengths[i];
    }
    if (!values.empty()) check(mysql_stmt_bind_param(stmt.get(), bindings.data()));
    bool updateLengths = true;
    check(mysql_stmt_attr_set(stmt.get(), STMT_ATTR_UPDATE_MAX_LENGTH, &updateLengths));
    check(mysql_stmt_execute(stmt.get()));
    QueryResult result;
    result.insertId = mysql_stmt_insert_id(stmt.get());
    if (mysql_stmt_field_count(stmt.get()) == 0) {
        result.affected = mysql_stmt_affected_rows(stmt.get());
        return result;
    }

    // SELECT: store rows, bind output buffers, fetch rows, and turn them into JSON.
    check(mysql_stmt_store_result(stmt.get()));
    std::unique_ptr<MYSQL_RES, decltype(&mysql_free_result)> metadata(
        mysql_stmt_result_metadata(stmt.get()), mysql_free_result);
    if (!metadata) throw AppError("DATABASE_ERROR", "Could not read database columns.");
    const auto count = mysql_num_fields(metadata.get());
    auto fields = mysql_fetch_fields(metadata.get());
    std::vector<std::vector<char>> buffers(count);
    std::vector<unsigned long> sizes(count);
    auto nulls = std::make_unique<bool[]>(count);
    std::vector<MYSQL_BIND> outputs(count);
    for (unsigned int i = 0; i < count; ++i) {
        if (fields[i].max_length > 16 * 1024 * 1024)
            throw AppError("DATABASE_ERROR", "A database value is too large to display.");
        buffers[i].resize(std::max(1UL, fields[i].max_length));
        outputs[i].buffer_type = MYSQL_TYPE_STRING;
        outputs[i].buffer = buffers[i].data();
        outputs[i].buffer_length = static_cast<unsigned long>(buffers[i].size());
        outputs[i].length = &sizes[i];
        outputs[i].is_null = &nulls[i];
    }
    check(mysql_stmt_bind_result(stmt.get(), outputs.data()));
    int status;
    while ((status = mysql_stmt_fetch(stmt.get())) != MYSQL_NO_DATA) {
        if (status) throw AppError("DATABASE_ERROR", "Could not read a complete database row.");
        Json row = Json::object();
        for (unsigned int i = 0; i < count; ++i) {
            if (nulls[i]) { row[fields[i].name] = nullptr; continue; }
            std::string value(buffers[i].data(), sizes[i]);
            switch (fields[i].type) {
            case MYSQL_TYPE_TINY: case MYSQL_TYPE_SHORT: case MYSQL_TYPE_LONG:
            case MYSQL_TYPE_LONGLONG: case MYSQL_TYPE_INT24:
                row[fields[i].name] = std::stoll(value); break;
            case MYSQL_TYPE_DECIMAL: case MYSQL_TYPE_NEWDECIMAL:
            case MYSQL_TYPE_FLOAT: case MYSQL_TYPE_DOUBLE:
                row[fields[i].name] = std::stod(value); break;
            default: row[fields[i].name] = value;
            }
        }
        result.rows.push_back(row);
    }
    // stmt and metadata are closed automatically, replacing repeated cleanup branches.
    return result;
}
