let loans = [];
let loanChart;

// Service
const service = {
    createProfile: async (profile) => {
        console.log("Mock create-profile:", profile);
        return { ok: true, message: "Profile created successfully!" };
    },

    uploadCsv: async (file) => {
        console.log("Uploaded CSV:", file.name);

        return new Promise((resolve, reject) => {
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    const loans = results.data.map((row, index) => ({
                        loanId: row.loanId,
                        status: row.status,
                        amount: parseFloat(row.amount) || 0,
                        tokenized: row.tokenized === "true" ? true : false,
                        investedAmount: parseFloat(row.investedAmount) || 0,
                    }));

                    resolve({ ok: true, loans });
                },
                error: (err) => {
                    reject({ ok: false, error: err });
                }
            });
        });
    },

    tokenizeLoan: async (loanId) => {
        console.log("Mock tokenize-loans:", loanId);
        return { ok: true, message: `Loan ${loanId} tokenized successfully!` };
    }
};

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
        const res = await service.createProfile(profile);
        if (res.ok) alert(res.message);
        else alert("Failed to create profile.");
        document.getElementById("name").value = "";
        document.getElementById("country").value = "";
        document.getElementById("foundingYear").value = "";
        document.getElementById("portfolio").value = "";
        document.getElementById("creditScore").value = "";
        document.getElementById("productType").value = "";
        document.getElementById("website").value = "";
        document.getElementById("contacts").value = "";
        renderProfile(profile)
    } catch (err) {
        alert(err);
    }
});

function renderProfile(profile) {
    const profileDiv = document.getElementById("profileInfo");
    profileDiv.innerHTML = `
        <h3 class="text-lg font-semibold mb-2">Profile Details</h3>
        <p><strong>Name:</strong> ${profile.name}</p>
        <p><strong>Country:</strong> ${profile.country}</p>
        <p><strong>Founding Year:</strong> ${profile.foundingYear}</p>
        <p><strong>Total Portfolio:</strong> ${profile.portfolio}</p>
        <p><strong>Credit Risk Score:</strong> ${profile.creditScore}</p>
        <p><strong>Product Type:</strong> ${profile.productType}</p>
        <p><strong>Website:</strong> <a href="${profile.website}" target="_blank" class="text-blue-600 underline">${profile.website}</a></p>
        <p><strong>Contacts:</strong> ${profile.contacts}</p>
    `;
}

// Import loan data
document.getElementById("uploadCsvBtn").addEventListener("click", async () => {
    const fileInput = document.getElementById("csvFile");
    if (!fileInput.files.length) return alert("Please select a file");

    try {
        const res = await service.uploadCsv(fileInput.files[0]);
        if (!res.ok) return alert("Failed to upload CSV");

        loans = res.loans;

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
        const expiry = new Date(loan.expiryDate); // If there is an expiryDate for each loan
        if (expiry < today) loan.status = "EXPIRED";
    });
}

// View dashboard
function renderLoanTable() {
    const tbody = document.getElementById("loanTableBody");
    tbody.innerHTML = "";
    loans.forEach(loan => {
        const tr = document.createElement("tr");
        let actionButton = "";
        if (loan.tokenized) {
            actionButton = `<button class="bg-gray-400 text-white px-2 py-1 rounded cursor-not-allowed" disabled>
                                Tokenized
                            </button>`;
        } else {
            actionButton = `<button class="bg-green-600 text-white px-2 py-1 rounded" onclick="tokenizeLoan('${loan.loanId}')">
                                Tokenize
                            </button>`;
        }
        tr.innerHTML = `
          <td class="border px-3 py-2">${loan.loanId}</td>
          <td class="border px-3 py-2">${loan.status}</td>
          <td class="border px-3 py-2">${loan.amount.toFixed(2)}</td>
          <td class="border px-3 py-2">${actionButton}</td>
        `;
        tbody.appendChild(tr);
    });
    updateLoanStatus();
}

// Tokenize loans
async function tokenizeLoan(loanId) {
    try {
        const res = await service.tokenizeLoan(loanId);
        if (res.ok) {
            const loan = loans.find(l => l.loanId === loanId);
            if (loan) loan.tokenized = true;
            updateDashboard();
            renderLoanTable();
            alert(res.message);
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