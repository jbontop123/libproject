#pragma once
#include "database.h"
#include <cmath>
#include <ctime>
#include <regex>

inline void require(bool condition, const std::string& message) {
    if (!condition) throw AppError("INPUT_ERROR", message);
}

inline int whole(const Json& value, const std::string& label, int minimum = 1, int maximum = 2147483647) {
    require(value.is_number_integer(), label + " must be a whole number.");
    const auto number = value.get<long long>();
    require(number >= minimum && number <= maximum, label + " is outside the allowed range.");
    return static_cast<int>(number);
}

inline std::string textField(const Json& input, const char* key, size_t maximum, bool required = true) {
    require(input.contains(key) && input[key].is_string(), std::string("Invalid ") + key + ".");
    auto value = input[key].get<std::string>();
    const auto first = value.find_first_not_of(" \t\r\n");
    value = first == std::string::npos ? "" : value.substr(first, value.find_last_not_of(" \t\r\n") - first + 1);
    // Count UTF-8 characters, rather than bytes, for MySQL VARCHAR limits.
    size_t characters = 0;
    for (unsigned char ch : value) if ((ch & 0xc0) != 0x80) ++characters;
    require((!required || !value.empty()) && characters <= maximum && value.find('\0') == std::string::npos,
            std::string(key) + " must " + (required ? "contain text and " : "") + "be at most " + std::to_string(maximum) + " characters.");
    return value;
}

inline std::string today() {
    std::time_t now = std::time(nullptr);
    std::tm date = *std::localtime(&now);
    char buffer[11];
    std::strftime(buffer, sizeof(buffer), "%Y-%m-%d", &date);
    return buffer;
}

inline std::string dateField(const Json& input, const char* key) {
    auto value = textField(input, key, 10);
    require(std::regex_match(value, std::regex("[0-9]{4}-[0-9]{2}-[0-9]{2}")), std::string("Invalid ") + key + ".");
    int year = std::stoi(value.substr(0, 4)), month = std::stoi(value.substr(5, 2)), day = std::stoi(value.substr(8, 2));
    require(year >= 1000 && month >= 1 && month <= 12, "Invalid calendar date.");
    int days[] = {31,28,31,30,31,30,31,31,30,31,30,31};
    if (year % 4 == 0 && (year % 100 != 0 || year % 400 == 0)) days[1] = 29;
    require(day >= 1 && day <= days[month - 1], "Invalid calendar date.");
    return value;
}

inline Json optionalText(const std::string& value) { return value.empty() ? Json(nullptr) : Json(value); }
