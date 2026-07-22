from flask import Flask, request, jsonify, redirect
import sqlite3
import random
import string

app = Flask(__name__)

# Create database
conn = sqlite3.connect("database.db")
cursor = conn.cursor()

cursor.execute("""
CREATE TABLE IF NOT EXISTS urls(
id INTEGER PRIMARY KEY AUTOINCREMENT,
short_code TEXT UNIQUE,
long_url TEXT
)
""")

conn.commit()
conn.close()


def generate_code():
    return ''.join(random.choices(string.ascii_letters + string.digits, k=6))


@app.route("/shorten", methods=["POST"])
def shorten():

    data = request.get_json()

    long_url = data["url"]

    short_code = generate_code()

    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    cursor.execute(
        "INSERT INTO urls(short_code,long_url) VALUES(?,?)",
        (short_code, long_url)
    )

    conn.commit()
    conn.close()

    return jsonify({
        "short_url": f"http://localhost:5000/{short_code}"
    })


@app.route("/<short_code>")
def redirect_url(short_code):

    conn = sqlite3.connect("database.db")
    cursor = conn.cursor()

    cursor.execute(
        "SELECT long_url FROM urls WHERE short_code=?",
        (short_code,)
    )

    result = cursor.fetchone()

    conn.close()

    if result:
        return redirect(result[0])

    return "URL not found", 404


if __name__ == "__main__":
    app.run(debug=True)