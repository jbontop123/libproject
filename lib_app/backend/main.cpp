// Adapted from your original MySQL C++ program.
// Instead of cin prompts and a demonstration INSERT/DELETE, the GUI chooses ONE operation.
#include "database.h"
#include <iostream>

Json handleRequest(Database& db, const std::string& operation, const Json& input) {
    if (operation == "snapshot") {
        // The same SELECT as your original program, plus the other four tables.
        return {
            {"books", db.query("SELECT book_id,book_title,author,category,total_copies FROM books ORDER BY book_id DESC").rows},
            {"members", db.query("SELECT member_id,name,email,phone_number,city FROM members ORDER BY member_id").rows},
            {"loans", db.query("SELECT loan_id,member_id,loan_date,due_date,return_date,total_quantity FROM loans ORDER BY loan_id DESC").rows},
            {"loanitems", db.query("SELECT item_id,loan_id,book_id,quantity FROM loanitems ORDER BY item_id").rows},
            {"fine_payments", db.query("SELECT payment_id,amount,loan_id,payment_date FROM fine_payments ORDER BY payment_id").rows}
        };
    }
    if (operation == "addBook") return saveBook(db, input, false);
    if (operation == "updateBook") return saveBook(db, input, true);
    if (operation == "deleteBook") return deleteBook(db, input);
    if (operation == "addMember") return saveMember(db, input, false);
    if (operation == "updateMember") return saveMember(db, input, true);
    if (operation == "deleteMember") return deleteMember(db, input);
    if (operation == "issueLoan") return issueLoan(db, input);
    if (operation == "returnLoan") return returnLoan(db, input);
    if (operation == "recordPayment") return recordPayment(db, input);
    throw AppError("INPUT_ERROR", "Unknown library operation.");
}

int main() {
    Json reply;
    try {
        // Electron writes one JSON request to stdin. Nothing is passed through a shell.
        // The password travels in this private pipe, never command-line arguments or logs.
        std::string line;
        char ch;
        while (std::cin.get(ch) && ch != '\n') {
            if (line.size() >= 1024 * 1024) throw AppError("INPUT_ERROR", "Request is too large.");
            line += ch;
        }
        auto request = Json::parse(line);
        auto operation = request.at("operation").get<std::string>();
        Database db(request.at("config"));
        db.begin(operation == "snapshot");
        auto data = handleRequest(db, operation, request.value("input", Json(nullptr)));
        db.commit();
        reply = {{"ok", true}, {"data", data}};
    } catch (const AppError& error) {
        reply = {{"ok", false}, {"code", error.code}, {"error", error.what()}};
    } catch (const Json::exception&) {
        reply = {{"ok", false}, {"code", "INPUT_ERROR"}, {"error", "Missing or invalid request fields."}};
    } catch (const std::exception&) {
        reply = {{"ok", false}, {"code", "BACKEND_ERROR"}, {"error", "The C++ backend could not complete the request."}};
    }
    // stdout contains ONLY a JSON response so Electron can parse it reliably.
    std::cout << reply.dump() << std::endl;
    return 0;
}
