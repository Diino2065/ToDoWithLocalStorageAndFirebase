"use client";

import React, { JSX, useEffect, useMemo, useState } from "react";
import { doc, onSnapshot, setDoc, getDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";

type Todo = { id: string; text: string; done: boolean };
type User = { id: string; name: string; todos: Todo[] };

const STORAGE_KEY = "todo-dashboard:v1";

function makeId(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

export default function ToDoDashboard(): JSX.Element {
  const [users, setUsers] = useState<User[]>(() => {
    try {
      const raw = typeof window !== "undefined" && localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as User[];
    } catch (e) {
      return [];
    }
  });

  const [selectedUserId, setSelectedUserId] = useState<string | null>(() => {
    try {
      const raw = typeof window !== "undefined" && localStorage.getItem(`${STORAGE_KEY}:selected`);
      return raw || null;
    } catch (e) {
      return null;
    }
  });

  const [newUserName, setNewUserName] = useState("");
  const [newTodoText, setNewTodoText] = useState("");

  useEffect(() => {
   
  }, [users]);

  // Avoid creating Firestore references at module load time (can run during SSR).
  function getStateRef() {
    return doc(db, "todoApp", "dashboard");
  }


  useEffect(() => {
    let mounted = true;
    const stateRef = getStateRef();
    const unsub = onSnapshot(
      stateRef,
      (snap: any) => {
        if (!mounted) return;
        if (snap.exists()) {
          const data = snap.data() as any;
          if (data?.users) setUsers(data.users as User[]);
        }
      },
      (err: any) => {
        console.error("Firestore onSnapshot error:", err);
      }
    );

    
    (async () => {
      try {
        const existing = await getDoc(stateRef);
        if (!existing.exists()) {
          await setDoc(stateRef, { users: users });
        }
      } catch (e) {
      
        console.warn("Could not initialize Firestore state", e);
      }
    })();

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  
  async function syncUsersToFirestore(newUsers: User[]) {
    try {
      const stateRef = getStateRef();
      await setDoc(stateRef, { users: newUsers });
    } catch (e) {
      console.error("Failed to write users to Firestore", e);
    }
  }

  useEffect(() => {
    try {
      if (selectedUserId) localStorage.setItem(`${STORAGE_KEY}:selected`, selectedUserId);
    } catch (e) {
      // ignore
    }
  }, [selectedUserId]);

  const selectedUser = useMemo(() => users.find((u) => u.id === selectedUserId) ?? null, [users, selectedUserId]);

  function addUser() {
    const name = newUserName.trim();
    if (!name) return;
    const user: User = { id: makeId("user"), name, todos: [] };
    const newUsers = [...users, user];
    setUsers(newUsers);
    void syncUsersToFirestore(newUsers);
    setNewUserName("");
    setSelectedUserId(user.id);
  }

  function deleteUser(userId: string) {
    const newUsers = users.filter((u) => u.id !== userId);
    setUsers(newUsers);
    void syncUsersToFirestore(newUsers);
    if (selectedUserId === userId) setSelectedUserId(null);
  }

  function addTodo() {
    if (!selectedUser) return;
    const text = newTodoText.trim();
    if (!text) return;
    const todo: Todo = { id: makeId("toDo"), text, done: false };
    const newUsers = users.map((u) => (u.id === selectedUser.id ? { ...u, todos: [...u.todos, todo] } : u));
    setUsers(newUsers);
    void syncUsersToFirestore(newUsers);
    setNewTodoText("");
  }

  function toggleTodo(todoId: string) {
    if (!selectedUser) return;
    const newUsers = users.map((u) =>
      u.id === selectedUser.id ? { ...u, todos: u.todos.map((t) => (t.id === todoId ? { ...t, done: !t.done } : t)) } : u
    );
    setUsers(newUsers);
    void syncUsersToFirestore(newUsers);
  }

  function deleteTodo(todoId: string) {
    if (!selectedUser) return;
    const newUsers = users.map((u) => (u.id === selectedUser.id ? { ...u, todos: u.todos.filter((t) => t.id !== todoId) } : u));
    setUsers(newUsers);
    void syncUsersToFirestore(newUsers);
  }

  return (
    <div style={{ padding: 20, fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, 'Helvetica Neue', Arial" }}>
      <h1 style={{ margin: 0, marginBottom: 12 }}>ToDo Dashboard</h1>
      <div style={{ display: "flex", gap: 20 }}>
        <aside style={{ width: 260, borderRight: "1px solid #e5e7eb", paddingRight: 12 }}>
          <h2 style={{ fontSize: 16 }}>Users</h2>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            <input
              placeholder="New user name"
              value={newUserName}
              onChange={(e) => setNewUserName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addUser()}
              style={{ flex: 1, padding: 8, border: "1px solid #d1d5db", borderRadius: 6 }}
            />
            <button onClick={addUser} style={{ padding: "8px 10px" }}>
              Add
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {users.length === 0 && <div style={{ color: "#6b7280" }}>No users yet — add one above.</div>}
            {users.map((u) => (
              <div
                key={u.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: 8,
                  borderRadius: 6,
                  background: u.id === selectedUserId ? "#eef2ff" : "transparent",
                  cursor: "pointer",
                }}
            onClick={() => setSelectedUserId(u.id)}
>
  <div style={{ display: "flex", justifyContent: "space-between" }}>
    <div>
      <div style={{ fontWeight: 600 }}>{u.name}</div>
      <div style={{ fontSize: 12, color: "#6b7280" }}>{u.todos.length} items</div>
    </div>

    <div style={{ display: "flex", gap: 6 }}>
      <button
        title="Delete user"
        onClick={(e) => {
          e.stopPropagation();
          if (confirm(`Delete user "${u.name}" and their todos?`)) deleteUser(u.id);
        }}
        style={{ padding: "6px 8px" }}
      >
        X
      </button>
    </div>
  </div>
</div>
            ))}
            </div>
        </aside>


        <main style={{ flex: 1 }}>
          {selectedUser ? (
            <div>
              <h2 style={{ marginTop: 0 }}>{selectedUser.name}'s ToDos</h2>

              <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                <input
                  placeholder="New todo"
                  value={newTodoText}
                  onChange={(e) => setNewTodoText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTodo()}
                  style={{ flex: 1, padding: 8, border: "1px solid #d1d5db", borderRadius: 6 }}
                />
                <button onClick={addTodo} style={{ padding: "8px 10px" }}>
                  Add
                </button>
              </div>

              <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                {selectedUser.todos.length === 0 && (
                  <li style={{ color: "#6b7280" }}>No todos yet — add one above.</li>
                )}
                {selectedUser.todos.map((t) => (
                  <li
                    key={t.id}
                    style={{ display: "flex", alignItems: "center", gap: 12, padding: 8, borderBottom: "1px solid #f3f4f6" }}
                  >
                    <input type="checkbox" checked={t.done} onChange={() => toggleTodo(t.id)} />
                    <div style={{ flex: 1, textDecoration: t.done ? "line-through" : "none" }}>{t.text}</div>
                    <button
                      onClick={() => deleteTodo(t.id)}
                      style={{ padding: "6px 8px" }}
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div style={{ color: "#374151" }}>Select a user or add a new user to get started.</div>
          )}
        </main>
      </div>
    </div>
  );
}
// Add scoped styles for the ToDo dashboard by finding the component root and injecting a stylesheet.
// This runs at module load time in the browser and will not affect server rendering.
if (typeof document !== "undefined") {
    const STYLE_ID = "todo-dashboard-enhanced-styles";
    if (!document.getElementById(STYLE_ID)) {
        const css = `
/* Scoped to the detected dashboard root class */
.todo-dashboard-root {
    max-width: 1100px;
    margin: 24px auto;
    padding: 20px;
    box-sizing: border-box;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial;
    color: #111827;
}

/* Header */
.todo-dashboard-root > h1 {
    margin: 0 0 14px 0;
    font-size: 28px;
    letter-spacing: -0.2px;
}

/* Layout */
.todo-dashboard-root > div {
    display: flex;
    gap: 20px;
    align-items: flex-start;
}

/* Sidebar */
.todo-dashboard-root aside {
    width: 280px;
    border-right: 1px solid #e5e7eb;
    padding-right: 16px;
    box-sizing: border-box;
}

.todo-dashboard-root aside h2 {
    margin: 0 0 10px 0;
    font-size: 16px;
}

/* New user input row */
.todo-dashboard-root aside > div > div input,
.todo-dashboard-root main > div > div input {
    width: 100%;
    padding: 10px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    outline: none;
    font-size: 14px;
    box-sizing: border-box;
}

.todo-dashboard-root button {
    background: #111827;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 8px 12px;
    cursor: pointer;
    font-size: 14px;
}

.todo-dashboard-root button:hover {
    opacity: 0.95;
}

/* Users list */
.todo-dashboard-root aside div[style*="cursor: pointer"] {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    padding: 8px;
    border-radius: 8px;
    transition: background .12s ease, transform .06s ease;
}

.todo-dashboard-root aside div[style*="cursor: pointer"]:hover {
    background: #f8fafc !important;
    transform: translateY(-1px);
}

.todo-dashboard-root aside div[style*="cursor: pointer"] > div {
    display: flex;
    gap: 12px;
    align-items: center;
}

.todo-dashboard-root aside .user-name {
    font-weight: 600;
}

.todo-dashboard-root aside .user-meta {
    font-size: 12px;
    color: #6b7280;
}

/* Main content */
.todo-dashboard-root main {
    flex: 1;
    padding-left: 10px;
    box-sizing: border-box;
}

.todo-dashboard-root main h2 {
    margin-top: 0;
}

/* Todo list */
.todo-dashboard-root main ul {
    list-style: none;
    padding: 0;
    margin: 0;
    border-radius: 8px;
    overflow: hidden;
    background: #fff;
    border: 1px solid #f3f4f6;
}

.todo-dashboard-root main ul li {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 12px;
    border-bottom: 1px solid #f3f4f6;
}

.todo-dashboard-root main ul li:last-child {
    border-bottom: none;
}

.todo-dashboard-root main ul li input[type="checkbox"] {
    width: 18px;
    height: 18px;
    cursor: pointer;
}

/* Todo text */
.todo-dashboard-root main ul li div {
    flex: 1;
    font-size: 15px;
    color: #111827;
}

/* Delete buttons small */
.todo-dashboard-root button[title="Delete user"],
.todo-dashboard-root main ul li button {
    background: transparent;
    color: #ef4444;
    padding: 6px 8px;
    border-radius: 6px;
    border: 1px solid transparent;
    transition: background .12s ease, color .12s ease;
}

.todo-dashboard-root button[title="Delete user"]:hover,
.todo-dashboard-root main ul li button:hover {
    background: rgba(239,68,68,0.06);
}

/* Empty states */
.todo-dashboard-root aside .empty,
.todo-dashboard-root main .empty {
    color: #6b7280;
    padding: 8px 0;
}

/* Responsive */
@media (max-width: 720px) {
    .todo-dashboard-root > div {
        flex-direction: column;
    }
    .todo-dashboard-root aside {
        width: 100%;
        border-right: none;
        padding-right: 0;
        border-bottom: 1px solid #e5e7eb;
        padding-bottom: 12px;
        margin-bottom: 12px;
    }
}
        `;
        const styleEl = document.createElement("style");
        styleEl.id = STYLE_ID;
        styleEl.appendChild(document.createTextNode(css));
        document.head.appendChild(styleEl);
    }

   
    function markDashboardRoot() {
        const headings = Array.from(document.querySelectorAll("h1"));
        for (const h of headings) {
            if (h.textContent && h.textContent.trim() === "ToDo Dashboard") {
                const root = h.closest("div");
                if (root && !root.classList.contains("todo-dashboard-root")) {
                    root.classList.add("todo-dashboard-root");
                }
                return;
            }
        }
    }

   
    markDashboardRoot();

    const observer = new MutationObserver(() => markDashboardRoot());
    observer.observe(document.body, { childList: true, subtree: true });
}