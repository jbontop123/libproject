#include "validation.h"

Json saveMember(Database& db, const Json& input, bool editing) {
    auto name = textField(input, "name", 50);
    auto email = textField(input, "email", 100);
    auto phone = textField(input, "phone_number", 25, false);
    auto city = textField(input, "city", 25, false);
    require(std::regex_match(email, std::regex(R"([^\s@]+@[^\s@]+\.[^\s@]+)")), "Enter a valid email address.");
    if (!editing) {
        auto result = db.query("INSERT INTO members (name,email,phone_number,city) VALUES (?,?,?,?)",
                               {name, email, optionalText(phone), optionalText(city)});
        return {{"member_id", result.insertId}};
    }
    int id = whole(input.at("member_id"), "Member ID");
    auto result = db.query("UPDATE members SET name=?,email=?,phone_number=?,city=? WHERE member_id=?",
                           {name, email, optionalText(phone), optionalText(city), id});
    require(result.affected != 0, "Member not found.");
    return {{"member_id", id}};
}

Json deleteMember(Database& db, const Json& input) {
    int id = whole(input, "Member ID");
    auto result = db.query("DELETE FROM members WHERE member_id=?", {id});
    require(result.affected != 0, "Member not found.");
    return {{"member_id", id}};
}
