#pragma once
#include <mysql.h>
#include <nlohmann/json.hpp>
#include <memory>
#include <stdexcept>
#include <string>
#include <vector>

using Json = nlohmann::json;

// A safe message for the GUI, rather than raw MySQL errors or credentials.
struct AppError : std::runtime_error {
    std::string code;
    AppError(std::string code, std::string message)
        : std::runtime_error(message), code(std::move(code)) {}
};

struct QueryResult {
    Json rows = Json::array();
    unsigned long long insertId = 0;
    unsigned long long affected = 0;
};

// Owns the MYSQL pointer from your original main(). The destructor always closes it.
class Database {
    std::unique_ptr<MYSQL, decltype(&mysql_close)> conn{nullptr, mysql_close};
    bool inTransaction = false;
public:
    explicit Database(const Json& config);
    ~Database();
    QueryResult query(const std::string& sql, const std::vector<Json>& values = {});
    void begin(bool readOnly = false);
    void commit();
};

Json handleRequest(Database& db, const std::string& operation, const Json& input);
Json saveBook(Database& db, const Json& input, bool editing);
Json deleteBook(Database& db, const Json& input);
Json saveMember(Database& db, const Json& input, bool editing);
Json deleteMember(Database& db, const Json& input);
Json issueLoan(Database& db, const Json& input);
Json returnLoan(Database& db, const Json& input);
Json recordPayment(Database& db, const Json& input);
