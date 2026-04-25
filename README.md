# OMS — OTT Management System

> A full-stack web application for managing streaming service databases with an interactive SQL query editor.

**CSCE 5350 - Fundamentals of Database Systems | Group 13 | University of North Texas**

---

## Overview

OMS is a web-based Database Query Management System that simulates a real-world OTT (Over-The-Top) streaming platform like Netflix. It allows users to interact with a relational SQLite database through a visual SQL editor — executing queries, loading sample data, and downloading results.

---

## Features

- **7 Relational Tables** — User, Subscription, Subscription_Plan, Content, Device, Viewing_History, Payment
- **Interactive SQL Editor** — Write and execute any SQL query in real time
- **Sample Data Generator** — Load 3,000–10,000 realistic records using the Faker library
- **Export Results** — Download query results as CSV or PNG
- **Toast Notifications** — Real-time feedback for every action
- **Dark UI** — Clean, dark-themed interface with a red accent design

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.x + Flask |
| Database | SQLite3 |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Data Generation | Faker Library |
| API Format | JSON (REST) |

---

## Project Structure

```
OMS/
├── app.py                  # Flask backend — routes & database logic
├── oms_database.db         # SQLite database (auto-created on first run)
├── static/
│   ├── css/
│   │   └── style.css       # UI styling (dark theme)
│   └── js/
│       └── script.js       # Frontend logic & table management
└── templates/
    └── index.html          # Main web interface
```

---

## How to Run

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR-USERNAME/OMS-Database-System.git
cd OMS-Database-System
```

### 2. Install Dependencies
```bash
pip install flask faker
```

### 3. Start the Flask Server
Use the main folder"OMS" to run this command
```bash
python app.py
```

### 4. Open in Browser
```
http://localhost:5000
```

---

## Database Schema

```
Subscription_Plan ──┐
                    ├──► Subscription ──► Payment
User ───────────────┘
 │
 ├──► Device
 └──► Viewing_History ◄── Content
```

All 7 tables are in **BCNF** with proper primary keys, foreign keys, NOT NULL constraints, and a UNIQUE constraint on `User.email`.

---

## Example Queries

**View all active subscriptions:**
```sql
SELECT u.name, sp.plan_name, s.status
FROM Subscription s
INNER JOIN User u ON s.user_id = u.user_id
INNER JOIN Subscription_Plan sp ON s.plan_id = sp.plan_id
WHERE s.status = 'Active'
LIMIT 50;
```

**Revenue by plan:**
```sql
SELECT sp.plan_name, COUNT(s.subscription_id) AS subscriptions, SUM(p.amount) AS total_revenue
FROM Subscription_Plan sp
LEFT JOIN Subscription s ON sp.plan_id = s.plan_id
LEFT JOIN Payment p ON s.subscription_id = p.subscription_id
GROUP BY sp.plan_id
ORDER BY total_revenue DESC;
```

---

## Team Members

| Name | UNT ID |
|------|--------|
| Sri Sruthi Khyathi Boggaram | 11912134 |
| Laxmidhar Reddy Kothakapu | 11911861 |
| Ganesh Reddy Merla | 11797294 |
| Haritha Reddy Medikonda | 11888717 |

---

## License

This project was developed for academic purposes at the University of North Texas.
