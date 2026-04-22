const API = {
  register: "/auth/register",
  login: "/auth/login",
  protected: "/hi",
  addProduct: "/addProduct",
  updateProduct: "/updateProduct",
  deleteProduct: "/deleteProduct",
  viewProduct: "/viewProduct",
  viewAllProducts: "/viewAllProducts"
};

function setMessage(id, text, type) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = text;
  el.className = `message ${type || ""}`;
}

function parseError(errData) {
  if (!errData) return "Something went wrong";
  if (typeof errData === "string") return errData;
  if (errData.message) return errData.message;
  return "Request failed";
}

async function registerUser(event) {
  event.preventDefault();
  const name = document.getElementById("name").value.trim();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  setMessage("registerMessage", "Creating account...", "");

  try {
    const res = await fetch(API.register, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, username, password })
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setMessage("registerMessage", parseError(data), "error");
      return;
    }

    setMessage(
      "registerMessage",
      data?.message || "Registered successfully. Redirecting...",
      "success"
    );

    setTimeout(() => {
      window.location.href = "/login.html";
    }, 900);
  } catch (err) {
    setMessage("registerMessage", "Server unavailable", "error");
  }
}

async function loginUser(event) {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  setMessage("loginMessage", "Logging in...", "");

  try {
    const res = await fetch(API.login, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      setMessage("loginMessage", parseError(data), "error");
      return;
    }

    localStorage.setItem("token", data.token);
    localStorage.setItem("username", data.username || username);
    localStorage.setItem("tokenType", data.tokenType || "Bearer");

    setMessage("loginMessage", "Login successful", "success");

    // Backend response does not expose role, so use username convention.
    const isAdmin = (data.username || username).toLowerCase() === "admin";
    window.location.href = isAdmin ? "/admin_home.html" : "/customer_home.html";
  } catch (err) {
    setMessage("loginMessage", "Server unavailable", "error");
  }
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("tokenType");
  window.location.href = "/index.html";
}

function showComingSoon(event) {
  event.preventDefault();
  setMessage("adminMessage", "User management will be added soon", "");
}

function authHeaders() {
  const token = localStorage.getItem("token");
  const tokenType = localStorage.getItem("tokenType") || "Bearer";
  return {
    "Content-Type": "application/json",
    Authorization: `${tokenType} ${token}`
  };
}

function renderProductsTable(products) {
  const container = document.getElementById("productsTable");
  if (!container) return;

  if (!products || products.length === 0) {
    container.innerHTML = "<p class='hint'>No products found.</p>";
    return;
  }

  const rows = products
    .map(
      (p) => `<tr>
        <td>${p.id ?? ""}</td>
        <td>${p.name ?? ""}</td>
        <td>${p.description ?? ""}</td>
        <td>${p.price ?? ""}</td>
        <td>${p.photoUrl ?? ""}</td>
      </tr>`
    )
    .join("");

  container.innerHTML = `<table class="table">
    <thead>
      <tr>
        <th>ID</th>
        <th>Name</th>
        <th>Description</th>
        <th>Price</th>
        <th>Photo URL</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

async function addProduct(event) {
  event.preventDefault();
  const payload = {
    name: document.getElementById("addName").value.trim(),
    description: document.getElementById("addDescription").value.trim(),
    price: Number(document.getElementById("addPrice").value),
    photoUrl: document.getElementById("addPhotoUrl").value.trim()
  };

  try {
    const res = await fetch(API.addProduct, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const text = await res.text();
    setMessage("productMessage", res.ok ? text : "Add product failed", res.ok ? "success" : "error");
  } catch (err) {
    setMessage("productMessage", "Cannot reach backend", "error");
  }
}

async function searchProduct(event) {
  event.preventDefault();
  const id = document.getElementById("searchId").value;
  if (!id) return;

  try {
    const res = await fetch(`${API.viewProduct}/${id}`, {
      headers: { Authorization: authHeaders().Authorization }
    });
    if (!res.ok) {
      setMessage("productMessage", "Product not found", "error");
      renderProductsTable([]);
      return;
    }
    const product = await res.json();
    renderProductsTable([product]);
    setMessage("productMessage", "Product loaded", "success");
  } catch (err) {
    setMessage("productMessage", "Cannot reach backend", "error");
  }
}

async function viewAllProducts() {
  try {
    const res = await fetch(API.viewAllProducts, {
      headers: { Authorization: authHeaders().Authorization }
    });
    if (!res.ok) {
      setMessage("productMessage", "Could not load products", "error");
      return;
    }
    const products = await res.json();
    renderProductsTable(products);
    setMessage("productMessage", `Loaded ${products.length} product(s)`, "success");
  } catch (err) {
    setMessage("productMessage", "Cannot reach backend", "error");
  }
}

async function updateProduct(event) {
  event.preventDefault();
  const payload = {
    id: Number(document.getElementById("updateId").value),
    name: document.getElementById("updateName").value.trim(),
    description: document.getElementById("updateDescription").value.trim(),
    price: Number(document.getElementById("updatePrice").value),
    photoUrl: document.getElementById("updatePhotoUrl").value.trim()
  };

  try {
    const res = await fetch(API.updateProduct, {
      method: "PATCH",
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const text = await res.text();
    setMessage("productMessage", res.ok ? text : "Update product failed", res.ok ? "success" : "error");
  } catch (err) {
    setMessage("productMessage", "Cannot reach backend", "error");
  }
}

async function deleteProduct(event) {
  event.preventDefault();
  const id = document.getElementById("deleteId").value;
  if (!id) return;

  try {
    const res = await fetch(`${API.deleteProduct}/${id}`, {
      method: "DELETE",
      headers: { Authorization: authHeaders().Authorization }
    });
    const text = await res.text();
    setMessage("productMessage", res.ok ? text : "Delete product failed", res.ok ? "success" : "error");
  } catch (err) {
    setMessage("productMessage", "Cannot reach backend", "error");
  }
}

async function checkProtectedAccess(messageId) {
  const token = localStorage.getItem("token");
  const tokenType = localStorage.getItem("tokenType") || "Bearer";

  if (!token) {
    setMessage(messageId, "Please login first", "error");
    return false;
  }

  try {
    const res = await fetch(API.protected, {
      headers: { Authorization: `${tokenType} ${token}` }
    });

    if (!res.ok) {
      setMessage(messageId, "Session expired, please login again", "error");
      setTimeout(() => (window.location.href = "/login.html"), 900);
      return false;
    }

    const text = await res.text();
    setMessage(messageId, text, "success");
    return true;
  } catch (err) {
    setMessage(messageId, "Cannot reach backend", "error");
    return false;
  }
}
