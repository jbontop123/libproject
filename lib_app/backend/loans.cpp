#include "validation.h"
#include <map>

Json issueLoan(Database& db, const Json& input) {
    int memberId = whole(input.at("member_id"), "Member ID");
    auto loanDate = dateField(input, "loan_date");
    auto dueDate = dateField(input, "due_date");
    require(loanDate <= today(), "The loan date cannot be in the future.");
    require(dueDate >= loanDate, "The due date cannot be before the loan date.");
    int limit = whole(input.value("max_books", Json(100)), "Borrowing limit", 1, 100);
    const auto& items = input.at("items");
    require(items.is_array() && !items.empty() && items.size() <= 100, "Select between 1 and 100 books.");

    // A map keeps book IDs sorted, so simultaneous requests lock in the same order.
    std::map<int, int> quantities;
    int total = 0;
    for (const auto& item : items) {
        int bookId = whole(item.at("book_id"), "Book ID");
        int quantity = whole(item.at("quantity"), "Quantity", 1, 100);
        require(quantities.count(bookId) == 0, "Select each book only once; use Quantity for extra copies.");
        quantities[bookId] = quantity;
        total += quantity;
    }
    require(total <= 100, "A loan cannot contain more than 100 copies.");

    // Lock the member to prevent two requests from exceeding their borrowing limit.
    auto member = db.query("SELECT member_id FROM members WHERE member_id=? FOR UPDATE", {memberId});
    require(!member.rows.empty(), "Member not found.");
    auto active = db.query("SELECT COALESCE(SUM(total_quantity),0) AS borrowed FROM loans WHERE member_id=? AND return_date IS NULL", {memberId});
    int borrowed = active.rows[0]["borrowed"].get<int>();
    require(borrowed + total <= limit, "This member already has " + std::to_string(borrowed) + " copies on loan. The borrowing limit is " + std::to_string(limit) + ".");

    for (const auto& [bookId, quantity] : quantities) {
        auto book = db.query("SELECT book_title,total_copies FROM books WHERE book_id=? FOR UPDATE", {bookId});
        require(!book.rows.empty(), "A selected book no longer exists.");
        auto used = db.query("SELECT COALESCE(SUM(li.quantity),0) AS borrowed FROM loanitems li JOIN loans l ON l.loan_id=li.loan_id WHERE li.book_id=? AND l.return_date IS NULL", {bookId});
        int available = book.rows[0]["total_copies"].get<int>() - used.rows[0]["borrowed"].get<int>();
        require(quantity <= available, book.rows[0]["book_title"].get<std::string>() + " has only " + std::to_string(available) + " available copies.");
    }

    // Both tables are saved in the same transaction: all rows succeed, or none do.
    auto loan = db.query("INSERT INTO loans (member_id,loan_date,due_date,return_date,total_quantity) VALUES (?,?,?,NULL,?)",
                         {memberId, loanDate, dueDate, total});
    for (const auto& [bookId, quantity] : quantities)
        db.query("INSERT INTO loanitems (loan_id,book_id,quantity) VALUES (?,?,?)", {loan.insertId, bookId, quantity});
    return {{"loan_id", loan.insertId}};
}

Json returnLoan(Database& db, const Json& input) {
    int id = whole(input.at("loan_id"), "Loan ID");
    auto date = dateField(input, "return_date");
    require(date <= today(), "Return date cannot be in the future.");
    auto loan = db.query("SELECT loan_date,return_date FROM loans WHERE loan_id=? FOR UPDATE", {id});
    require(!loan.rows.empty(), "Loan not found.");
    require(loan.rows[0]["return_date"].is_null(), "This loan has already been returned.");
    require(date >= loan.rows[0]["loan_date"].get<std::string>(), "Return date cannot be before the loan date.");
    // This schema returns the entire loan together, not individual loan items.
    db.query("UPDATE loans SET return_date=? WHERE loan_id=?", {date, id});
    return {{"loan_id", id}};
}

Json recordPayment(Database& db, const Json& input) {
    int id = whole(input.at("loan_id"), "Loan ID");
    auto date = dateField(input, "payment_date");
    require(date <= today(), "Payment date cannot be in the future.");
    require(input.at("amount").is_number(), "Enter a valid payment amount.");
    double amount = input["amount"].get<double>();
    require(std::isfinite(amount) && amount > 0 && amount <= 99999999.99 &&
            std::abs(amount * 100 - std::round(amount * 100)) < 0.00001,
            "Enter a positive amount with at most two decimal places.");
    auto loan = db.query("SELECT loan_date FROM loans WHERE loan_id=? FOR UPDATE", {id});
    require(!loan.rows.empty(), "Loan not found.");
    require(date >= loan.rows[0]["loan_date"].get<std::string>(), "Payment date cannot be before the loan date.");
    auto payment = db.query("INSERT INTO fine_payments (amount,loan_id,payment_date) VALUES (?,?,?)", {amount, id, date});
    return {{"payment_id", payment.insertId}};
}
