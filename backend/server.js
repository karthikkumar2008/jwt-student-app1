
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const app = express();

app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://jwt-student-app1-indol.vercel.app"
    ]
}));
app.use(express.json());

// Demo user store
let users = [];

let students = [
    { id: 1, name: "Ravi", course: "Java Full Stack" },
    { id: 2, name: "Kiran", course: "ReactJS" },
    { id: 3, name: "Suresh", course: "Angular" }
];

async function initializeUser() {
    const hashedPassword = await bcrypt.hash("admin123", 10);

    users.push({
        id: 1,
        username: "admin",
        password: hashedPassword
    });
}

// Normalize text for duplicate checking
function normalize(value) {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
}

// Login API
app.post("/api/login", async (req, res) => {
    const { username, password } = req.body;

    const user = users.find(u => u.username === username);

    if (!user) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const validPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!validPassword) {
        return res.status(401).json({
            message: "Invalid username or password"
        });
    }

    const token = jwt.sign(
        {
            id: user.id,
            username: user.username
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1h"
        }
    );

    res.json({
        message: "Login successful",
        token,
        username: user.username
    });
});

// JWT authentication middleware
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Access denied. Token missing."
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();
    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token"
        });
    }
}

// Get all students
app.get("/api/students", verifyToken, (req, res) => {
    res.json({
        message: "Students retrieved successfully",
        user: req.user.username,
        students
    });
});

// Add student - duplicate prevention
app.post("/api/students", verifyToken, (req, res) => {
    const { name, course } = req.body;

    if (
        typeof name !== "string" ||
        typeof course !== "string" ||
        !name.trim() ||
        !course.trim()
    ) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const cleanName = name.trim().replace(/\s+/g, " ");
    const cleanCourse = course.trim().replace(/\s+/g, " ");

    const duplicate = students.some(student =>
        normalize(student.name) === normalize(cleanName) &&
        normalize(student.course) === normalize(cleanCourse)
    );

    if (duplicate) {
        return res.status(409).json({
            message: "This student already exists in this course."
        });
    }

    const newStudent = {
        id: Date.now(),
        name: cleanName,
        course: cleanCourse
    };

    students.push(newStudent);

    res.status(201).json({
        message: "Student added successfully",
        student: newStudent
    });
});

// Edit student - duplicate prevention
app.put("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);
    const { name, course } = req.body;

    const student = students.find(s => s.id === id);

    if (!student) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    if (
        typeof name !== "string" ||
        typeof course !== "string" ||
        !name.trim() ||
        !course.trim()
    ) {
        return res.status(400).json({
            message: "Name and course are required"
        });
    }

    const cleanName = name.trim().replace(/\s+/g, " ");
    const cleanCourse = course.trim().replace(/\s+/g, " ");

    const duplicate = students.some(s =>
        s.id !== id &&
        normalize(s.name) === normalize(cleanName) &&
        normalize(s.course) === normalize(cleanCourse)
    );

    if (duplicate) {
        return res.status(409).json({
            message: "Student already exists."
        });
    }

    student.name = cleanName;
    student.course = cleanCourse;

    res.json({
        message: "Student updated successfully",
        student
    });
});

// Delete student
app.delete("/api/students/:id", verifyToken, (req, res) => {
    const id = Number(req.params.id);
    const initialLength = students.length;

    students = students.filter(s => s.id !== id);

    if (students.length === initialLength) {
        return res.status(404).json({
            message: "Student not found"
        });
    }

    res.json({
        message: "Student deleted successfully"
    });
});

// Start server
const PORT = process.env.PORT || 5000;

initializeUser().then(() => {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
});
