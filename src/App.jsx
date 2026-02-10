import React, { useEffect, useMemo, useState } from "react";
import Modal from "react-modal";
import { SnackbarProvider, useSnackbar } from "notistack";
import { FiEdit2, FiX } from "react-icons/fi";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import "./App.css";

Modal.setAppElement("#root");

const CATEGORIES = ["Food", "Entertainment", "Travel"];

const COLORS = {
  Food: "#7c3aed",
  Entertainment: "#f59e0b",
  Travel: "#fde047"
};

const ITEMS_PER_PAGE = 3;

function AppContainer() {
  return (
    <SnackbarProvider maxSnack={3}>
      <App />
    </SnackbarProvider>
  );
}

function App() {
  const { enqueueSnackbar } = useSnackbar();

  const [balance, setBalance] = useState(() => {
    const v = localStorage.getItem("balance");
    return v ? Number(v) : 5000;
  });

  const [expenses, setExpenses] = useState(() => {
    const v = localStorage.getItem("expenses");
    return v ? JSON.parse(v) : [];
  });

  const [showIncome, setShowIncome] = useState(false);
  const [showExpense, setShowExpense] = useState(false);

  const [incomeAmount, setIncomeAmount] = useState("");

  const [form, setForm] = useState({
    title: "",
    price: "",
    category: "",
    date: ""
  });

  const [editingId, setEditingId] = useState(null);

  const [page, setPage] = useState(1);

  useEffect(() => {
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem("balance", balance);
  }, [balance]);

  const totalExpense = useMemo(
    () => expenses.reduce((s, e) => s + Number(e.price), 0),
    [expenses]
  );

  const summary = useMemo(() => {
    const obj = { Food: 0, Entertainment: 0, Travel: 0 };
    expenses.forEach(e => {
      obj[e.category] += Number(e.price);
    });
    return Object.keys(obj).map(k => ({
      name: k,
      value: obj[k]
    }));
  }, [expenses]);

  const totalPages = Math.ceil(expenses.length / ITEMS_PER_PAGE);

  const paginatedExpenses = useMemo(() => {
    const start = (page - 1) * ITEMS_PER_PAGE;
    return expenses.slice(start, start + ITEMS_PER_PAGE);
  }, [expenses, page]);

  useEffect(() => {
    if (page > totalPages && totalPages > 0) {
      setPage(totalPages);
    }
    if (totalPages === 0) {
      setPage(1);
    }
  }, [totalPages, page]);

  const handleAddBalance = e => {
    e.preventDefault();

    const val = Number(incomeAmount);
    if (!val || val <= 0) {
      enqueueSnackbar("Enter valid income amount", { variant: "error" });
      return;
    }

    setBalance(b => b + val);
    setIncomeAmount("");
    setShowIncome(false);
  };

  const handleAddExpense = e => {
    e.preventDefault();

    const { title, price, category, date } = form;

    if (!title || !price || !category || !date) {
      enqueueSnackbar("All fields are required", { variant: "error" });
      return;
    }

    const p = Number(price);

    if (editingId === null && p > balance) {
      enqueueSnackbar("Insufficient wallet balance", { variant: "error" });
      return;
    }

    if (editingId !== null) {
      const old = expenses.find(x => x.id === editingId);
      const diff = p - Number(old.price);

      if (diff > balance) {
        enqueueSnackbar("Insufficient wallet balance", { variant: "error" });
        return;
      }

      setExpenses(prev =>
        prev.map(x =>
          x.id === editingId
            ? { ...x, title, price: p, category, date }
            : x
        )
      );

      setBalance(b => b - diff);
    } else {
      const newExpense = {
        id: Date.now(),
        title,
        price: p,
        category,
        date
      };

      setExpenses(prev => [newExpense, ...prev]);
      setBalance(b => b - p);
    }

    setForm({ title: "", price: "", category: "", date: "" });
    setEditingId(null);
    setShowExpense(false);
    setPage(1);
  };

  const handleDelete = id => {
    const ex = expenses.find(e => e.id === id);
    setExpenses(prev => prev.filter(e => e.id !== id));
    setBalance(b => b + Number(ex.price));
  };

  const handleEdit = e => {
    setForm({
      title: e.title,
      price: e.price,
      category: e.category,
      date: e.date
    });

    setEditingId(e.id);
    setShowExpense(true);
  };

  return (
    <div className="app-container">
      <h1>Expense Tracker</h1>

      <div className="top-section">
        <div className="info-card">
          <h2>
            Wallet Balance:
            <span className="balance-value"> ₹{balance}</span>
          </h2>

          <button
            type="button"
            className="income-btn"
            onClick={() => setShowIncome(true)}
          >
            + Add Income
          </button>
        </div>

        <div className="info-card">
          <h2>
            Expenses:
            <span className="expense-value"> ₹{totalExpense}</span>
          </h2>

          <button
            type="button"
            className="expense-btn"
            onClick={() => setShowExpense(true)}
          >
            + Add Expense
          </button>
        </div>

        <div className="chart-box">
          <div className="pie-wrapper">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={summary}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={90}
                  label
                >
                  {summary.map(e => (
                    <Cell key={e.name} fill={COLORS[e.name]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="legend">
            <span style={{ color: COLORS.Food }}>■ Food</span>
            <span style={{ color: COLORS.Entertainment }}>■ Entertainment</span>
            <span style={{ color: COLORS.Travel }}>■ Travel</span>
          </div>
        </div>
      </div>

      <div className="bottom-section">
        <div className="transactions">
          <h3>Recent Transactions</h3>

          {expenses.length === 0 && <p>No transactions!</p>}

          {paginatedExpenses.map(e => (
            <div key={e.id} className="transaction-card">
              <div className="transaction-left">
                <strong>{e.title}</strong>
                <span className="transaction-date">{e.date}</span>
              </div>

              <span className="transaction-amount">₹{e.price}</span>

              <div className="action-btns">
                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => handleDelete(e.id)}
                >
                  <FiX />
                </button>

                <button
                  type="button"
                  className="edit-btn"
                  onClick={() => handleEdit(e)}
                >
                  <FiEdit2 />
                </button>
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
              >
                Prev
              </button>

              <span>{page} / {totalPages}</span>

              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>

        <div className="top-expenses">
          <h3>Top Expenses</h3>

          <div className="top-expenses-box">
            <div className="bar-wrapper">
              <ResponsiveContainer>
                <BarChart data={summary}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#7c3aed" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showIncome}
        onRequestClose={() => setShowIncome(false)}
        className="modal"
        overlayClassName="overlay"
      >
        <form className="modal-form" onSubmit={handleAddBalance}>
          <h3>Add Balance</h3>

          <input
            type="number"
            placeholder="Income Amount"
            value={incomeAmount}
            onChange={e => setIncomeAmount(e.target.value)}
          />

          <div className="modal-actions">
            <button type="submit">Add Balance</button>
            <button type="button" onClick={() => setShowIncome(false)}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showExpense}
        onRequestClose={() => {
          setShowExpense(false);
          setEditingId(null);
        }}
        className="modal"
        overlayClassName="overlay"
      >
        <form className="modal-form" onSubmit={handleAddExpense}>
          <h3>{editingId ? "Edit Expense" : "Add Expense"}</h3>

          <input
            name="title"
            placeholder="Title"
            value={form.title}
            onChange={e =>
              setForm(f => ({ ...f, title: e.target.value }))
            }
          />

          <input
            name="price"
            type="number"
            placeholder="Price"
            value={form.price}
            onChange={e =>
              setForm(f => ({ ...f, price: e.target.value }))
            }
          />

          <select
            name="category"
            value={form.category}
            onChange={e =>
              setForm(f => ({ ...f, category: e.target.value }))
            }
          >
            <option value="">Select category</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <input
            name="date"
            type="date"
            value={form.date}
            onChange={e =>
              setForm(f => ({ ...f, date: e.target.value }))
            }
          />

          <div className="modal-actions">
            <button type="submit">Add Expense</button>
            <button
              type="button"
              onClick={() => {
                setShowExpense(false);
                setEditingId(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default AppContainer;
