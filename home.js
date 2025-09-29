let loans = [];
let loanChart;

// Create profile
document.getElementById("createProfileBtn").addEventListener("click", async () => {
    const profile = {
        name: document.getElementById("name").value,
        country: document.getElementById("country").value,
        foundingYear: document.getElementById("foundingYear").value,
        portfolio: document.getElementById("portfolio").value,
        creditScore: document.getElementById("creditScore").value,
        productType: document.getElementById("productType").value,
        website: document.getElementById("website").value,
        contacts: document.getElementById("contacts").value,
    };

    try {
        const res = await fetch("/api/create-profile", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(profile),
        });
        if (res.ok) alert("Profile Created!");
        else alert("Failed to create profile");
    } catch (err) {
        alert(err);
    }
});

// Import loan data
document.getElementById("uploadCsvBtn").addEventListener("click", async () => {
    const fileInput = document.getElementById("csvFile");
    if (!fileInput.files.length) return alert("Please select a file");

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    try {
        const res = await fetch("/api/upload-csv", {
            method: "POST",
            body: formData,
        });
        if (!res.ok) return alert("Failed to upload CSV");

        loans = await res.json();

        updateLoanStatus();
        renderLoanTable();
        updateDashboard();
        alert("CSV Uploaded and Loans Loaded!");
    } catch (err) {
        alert(err);
    }
});

// Loan status change
function updateLoanStatus() {
    const today = new Date();
    loans.forEach(loan => {
        const expiry = new Date(loan.expiryDate); // If there is an expiryDate for each loan?
        if (expiry < today) loan.status = "EXPIRED";
    });
}

// View dashboard
function renderLoanTable() {
    const tbody = document.getElementById("loanTableBody");
    tbody.innerHTML = "";
    loans.forEach(loan => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="border px-3 py-2">${loan.loanId}</td>
          <td class="border px-3 py-2">${loan.status}</td>
          <td class="border px-3 py-2">${loan.amount.toFixed(2)}</td>
          <td class="border px-3 py-2">
            <button class="bg-green-600 text-white px-2 py-1 rounded" onclick="tokenizeLoan('${loan.loanId}')">
              Tokenize
            </button>
          </td>
        `;
        tbody.appendChild(tr);
    });
    updateLoanStatus();
}

// Tokenize loans
async function tokenizeLoan(loanId) {
    try {
        const res = await fetch(`/api/tokenize-loans/${loanId}`, { method: "POST" });
        if (res.ok) {
            alert(`Loan ${loanId} tokenized!`);
        } else {
            alert(`Failed to tokenize loan ${loanId}`);
        }
    } catch (err) {
        alert(err);
    }
}

// Update Dashboard
function updateDashboard() {
    // total loan amount
    const totalLoans = loans.reduce((sum, l) => sum + l.amount, 0);
    //  total tokenised amount
    const totalTokenised = loans.filter(l => l.tokenized).reduce((sum, l) => sum + l.amount, 0);
    //  total invested amount
    const totalInvested = loans.reduce((sum, l) => sum + (l.investedAmount || 0), 0);

    const data = {
        labels: ["Total Loans", "Tokenised", "Invested"],
        datasets: [{
            label: "Amount (EUR)",
            data: [totalLoans, totalTokenised, totalInvested],
            backgroundColor: [
                "rgba(99, 102, 241, 0.7)",
                "rgba(16, 185, 129, 0.7)",
                "rgba(249, 115, 22, 0.7)"
            ]
        }]
    };

    const config = {
        type: "bar",
        data,
        options: {
            responsive: true,
            plugins: { legend: { position: "bottom" } },
            scales: { y: { beginAtZero: true } }
        }
    };

    if (loanChart) {
        loanChart.data = data;
        loanChart.update();
    } else {
        const ctx = document.getElementById("loanChart").getContext("2d");
        loanChart = new Chart(ctx, config);
    }
}