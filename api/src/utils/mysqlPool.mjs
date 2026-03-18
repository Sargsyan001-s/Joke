import mysql from "mysql2";

const pool = mysql.createPool({
  connectionLimit: 100,
  host: "mysql",
  port: "3306",
  user: "root",
  password: "passwordjoke",
  database: "joke_db"
});

const CREATE_JOKES_TABLE_SQL = `CREATE TABLE IF NOT EXISTS jokes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(100),
  setup TEXT,
  punchline TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)`;

pool.getConnection((err, connection) => {
  if (err) {
    console.error("MySQL connection error:", err.message);
    return;
  }

  console.log(`Connected to the MySQL DB - ID is ${connection.threadId}`);
  connection.query(CREATE_JOKES_TABLE_SQL, (tableError) => {
    if (tableError) {
      console.error("Failed to create jokes table:", tableError.message);
    } else {
      console.log("Jokes table was created");
    }
  });
  connection.release();
});

export default pool;
