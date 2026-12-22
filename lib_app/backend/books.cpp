#include "validation.h"

// INSERT and UPDATE use the same form fields and validation.
Json saveBook(Database& db, const Json& input, bool editing) {
    auto title = textField(input, "book_title", 100);
    auto author = textField(input, "author", 100);
    auto category = textField(input, "category", 50, false);
    int copies = whole(input.at("total_copies"), "Total copies", 0);
    if (!editing) {
        auto result = db.query(
            "INSERT INTO books (book_title,author,category,total_copies) VALUES (?,?,?,?)",
            {title, author, optionalText(category), copies});
        return {{"book_id", result.insertId}};
    }

    int id = whole(input.at("book_id"), "Book ID");
    auto book = db.query("SELECT book_id FROM books WHERE book_id=? FOR UPDATE", {id});
    require(!book.rows.empty(), "Book not found.");
    // Do not remove copies which are currently borrowed.
    auto borrowed = db.query(
        "SELECT COALESCE(SUM(li.quantity),0) AS borrowed FROM loanitems li "
        "JOIN loans l ON l.loan_id=li.loan_id WHERE li.book_id=? AND l.return_date IS NULL", {id});
    int activeCopies = borrowed.rows[0]["borrowed"].get<int>();
    require(copies >= activeCopies, std::to_string(activeCopies) + " copies are currently on loan. Return them before reducing total copies.");
    db.query("UPDATE books SET book_title=?,author=?,category=?,total_copies=? WHERE book_id=?",
             {title, author, optionalText(category), copies, id});
    return {{"book_id", id}};
}

Json deleteBook(Database& db, const Json& input) {
    int id = whole(input, "Book ID");
    // The foreign key rejects deletion if this book has any loan history.
    auto result = db.query("DELETE FROM books WHERE book_id=?", {id});
    require(result.affected != 0, "Book not found. Refresh the list.");
    return {{"book_id", id}};
}
