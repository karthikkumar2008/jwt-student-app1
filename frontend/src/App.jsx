
import React, { useState } from "react";
import axios from "axios";
import "./App.css";

// const API = "https://jwt-student-app2-bk0x.onrender.com/api";
const API = "https://jwt-student-app2-bk0x.onrender.com/api";
function App() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [token, setToken] = useState(
        localStorage.getItem("token") || ""
    );

    const [students, setStudents] = useState([]);
    const [name, setName] = useState("");
    const [course, setCourse] = useState("");
    const [message, setMessage] = useState("");

    // Edit states
    const [editingId, setEditingId] = useState(null);
    const [editName, setEditName] = useState("");
    const [editCourse, setEditCourse] = useState("");

    // Common authorization headers
    const getHeaders = () => ({
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    // Login
    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/login`,
                { username, password }
            );

            const receivedToken = response.data.token;

            localStorage.setItem("token", receivedToken);
            setToken(receivedToken);
            setMessage("Login successful!");

            await fetchStudents(receivedToken);
        } catch (error) {
            setMessage(
                error.response?.data?.message || "Login failed"
            );
        }
    };

    // Fetch students
    const fetchStudents = async (jwtToken = token) => {
        try {
            const response = await axios.get(
                `${API}/students`,
                {
                    headers: {
                        Authorization: `Bearer ${jwtToken}`
                    }
                }
            );

            setStudents(response.data.students);
        } catch (error) {
            setMessage(
                error.response?.data?.message ||
                "Unable to fetch students"
            );
        }
    };

    // Add student
    const addStudent = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                `${API}/students`,
                { name, course },
                getHeaders()
            );

            setName("");
            setCourse("");
            setMessage(response.data.message);
            await fetchStudents();

            window.alert("Student added successfully!");
        } catch (error) {
            const errorMessage =
                error.response?.data?.message ||
                "Unable to add student";

            setMessage(errorMessage);
            window.alert(errorMessage);
        }
    };

    // Start editing
    const startEdit = (student) => {
        setEditingId(student.id);
        setEditName(student.name);
        setEditCourse(student.course);
        setMessage("");
    };

    // Cancel editing
    const cancelEdit = () => {
        setEditingId(null);
        setEditName("");
        setEditCourse("");
    };

    // Save edited student
    const updateStudent = async (id) => {
        if (!editName.trim() || !editCourse.trim()) {
            window.alert("Name and course are required.");
            return;
        }

        try {
            const response = await axios.put(
                `${API}/students/${id}`,
                {
                    name: editName,
                    course: editCourse
                },
                getHeaders()
            );

            setMessage(response.data.message);
            cancelEdit();

            await fetchStudents();

            window.alert("Student updated successfully!");
        } catch (error) {
            const errorMessage =
                error.response?.data?.message ||
                "Unable to update student";

            setMessage(errorMessage);
            window.alert(errorMessage);
        }
    };

    // Delete student
    const deleteStudent = async (id) => {
        if (!window.confirm("Are you sure you want to delete this student?")) {
            return;
        }

        try {
            const response = await axios.delete(
                `${API}/students/${id}`,
                getHeaders()
            );

            if (editingId === id) {
                cancelEdit();
            }

            await fetchStudents();
            setMessage(response.data.message);
        } catch (error) {
            const errorMessage =
                error.response?.data?.message || "Delete failed";

            setMessage(errorMessage);
            window.alert(errorMessage);
        }
    };

    // Logout
    const logout = () => {
        localStorage.removeItem("token");
        setToken("");
        setStudents([]);
        setMessage("Logged out successfully");
        cancelEdit();
        setPassword("");
    };

    return (
        <div className="container">
            <h1>Secure Student Management</h1>
            <p className="message">{message}</p>

            {!token ? (
                <form onSubmit={handleLogin} className="login">
                    <h2>User Login</h2>

                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />

                    <button type="submit">Login</button>
                </form>
            ) : (
                <div>
                    <h2>Student Dashboard</h2>
                    <p>JWT Authentication Successful!</p>

                    <button onClick={logout}>Logout</button>

                    <button onClick={() => fetchStudents()}>
                        Get Students
                    </button>

                    <form onSubmit={addStudent} className="add-form">
                        <h3>Add New Student</h3>

                        <input
                            placeholder="Student Name"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                        />

                        <input
                            placeholder="Course"
                            value={course}
                            onChange={e => setCourse(e.target.value)}
                            required
                        />

                        <button type="submit">Add Student</button>
                    </form>

                    <h3>Student List</h3>

                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Course</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {students.map(student => (
                                <tr key={student.id}>
                                    <td>{student.id}</td>

                                    {editingId === student.id ? (
                                        <>
                                            <td>
                                                <input
                                                    value={editName}
                                                    onChange={e =>
                                                        setEditName(e.target.value)
                                                    }
                                                    placeholder="Student Name"
                                                />
                                            </td>

                                            <td>
                                                <input
                                                    value={editCourse}
                                                    onChange={e =>
                                                        setEditCourse(e.target.value)
                                                    }
                                                    placeholder="Course"
                                                />
                                            </td>

                                            <td>
                                                <button
                                                    onClick={() =>
                                                        updateStudent(student.id)
                                                    }
                                                >
                                                    Save
                                                </button>

                                                <button
                                                    onClick={cancelEdit}
                                                >
                                                    Cancel
                                                </button>
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td>{student.name}</td>
                                            <td>{student.course}</td>

                                            <td>
                                                <button
                                                    onClick={() =>
                                                        startEdit(student)
                                                    }
                                                >
                                                    Edit
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        deleteStudent(student.id)
                                                    }
                                                >
                                                    Delete
                                                </button>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}

export default App;
