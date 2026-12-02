import { useState, useEffect } from "react";
import { ShieldCheck, Search, Users } from "lucide-react";
import "./Admin.css";

function Admin() {
    const [search, setSearch] = useState("");

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busyUser, setBusyUser] = useState(null);
    const token = sessionStorage.getItem("authToken");

    useEffect(() => {
    async function fetchUsers() {
        try {
            const response = await fetch("/api/admin/profiles/", {
                headers: {
                    Authorization: `Token ${token}`
                }
            });

            if (!response.ok) {
                throw new Error("Failed to retrieve users.");
            }

            const data = await response.json();
            setUsers(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    fetchUsers();
}, [token]);

    const filteredUsers = users.filter((user) =>
        user.username.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase())
    );


    const activeUsers = users.filter((user) => user.is_active).length;

    async function toggleUserStatus(id) {
    setError("");
    setBusyUser(id);

    try {
        const response = await fetch(
            `/api/admin/profiles/${id}/toggle/`,
            {
                method: "PATCH",
                headers: {
                    Authorization: `Token ${token}`
                }
            }
        );

        if (!response.ok) {
            throw new Error("Failed to update profile status.");
        }

        const data = await response.json();

        setUsers((previousUsers) =>
            previousUsers.map((user) =>
                user.user_id === id
                    ? { ...user, is_active: data.is_active }
                    : user
            )
        );
    } catch (err) {
        setError(err.message);
    } finally {
        setBusyUser(null);
    }
}

    async function deleteUser(id) {
    if (!window.confirm("Are you sure you want to delete this user?")) {
        return;
    }

    setError("");
    setBusyUser(id);

    try {
        const response = await fetch(
            `/api/admin/users/${id}/`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Token ${token}`
                }
            }
        );

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.error || "Failed to delete user.");
        }

        setUsers((previousUsers) =>
            previousUsers.filter((user) => user.user_id !== id)
        );
    } catch (err) {
        setError(err.message);
    } finally {
        setBusyUser(null);
    }
}

    return (
        <div className="admin-page">

            <div className="admin-header">
                <ShieldCheck size={32} />
                <div>
                    <h1>Admin Tools</h1>
                    <p>Manage users and musician profiles</p>
                </div>
            </div>

            {error && (
                <p className="admin-error" role="alert">{error}</p>
            )}

            <div className="admin-stats">

                <div className="admin-stat-card">
                    <h3>Total Users</h3>
                    <p>{users.length}</p>
                </div>

                <div className="admin-stat-card">
                    <h3>Active Users</h3>
                    <p>{activeUsers}</p>
                </div>

                <div className="admin-stat-card">
                    <h3>Inactive Users</h3>
                    <p>{users.length - activeUsers}</p>
                </div>

            </div>

            <div className="admin-user-management">

                <h2>
                    <Users size={24} /> User Management
                </h2>

                <div className="admin-search">
                    <Search size={20} />
                    <input
                        type="text"
                        aria-label="Search users"
                        placeholder="Search by username or email..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                <div className="admin-user-list">

                    {loading && (
                        <p>Loading users...</p>
                    )}

                    {!loading && !error && filteredUsers.length === 0 && (
                        <p>No users found.</p>
                    )}

                    {filteredUsers.map((user) => (
                        <div className="admin-user-card" key={user.id}>

                            <div className="admin-user-info">
                                <h3>{user.username}</h3>
                                <p>{user.email}</p>

                                <span
                                    className={
                                        user.is_active
                                            ? "admin-status-active"
                                            : "admin-status-inactive"
                                    }
                                >
                                    {user.is_active ? "Active" : "Inactive"}
                                </span>
                            </div>

                            <div className="admin-user-actions">
                                <button
                                    type="button"
                                    className={
                                        user.is_active
                                            ? "admin-deactivate-button"
                                            : "admin-activate-button"
                                    }
                                    disabled={busyUser !== null}
                                    onClick={() => toggleUserStatus(user.user_id)}
                                >
                                    {user.is_active ? "Deactivate" : "Activate"}
                                </button>

                                <button
                                    type="button"
                                    className="admin-delete-button"
                                    disabled={busyUser !== null}
                                    onClick={() => deleteUser(user.user_id)}
                                >
                                    Delete
                                </button>
                            </div>

                        </div>
                    ))}

                </div>
            </div>
        </div>
    );
}

export default Admin;