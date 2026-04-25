// Database Tables Configuration - Based on 3NF Relational Schema
const tables = {
    "Subscription_Plan": {
        query: `CREATE TABLE Subscription_Plan (
    plan_id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_name TEXT NOT NULL,
    price REAL NOT NULL,
    duration INTEGER NOT NULL
);`,
        columns: ["plan_name", "price", "duration"]
    },
    "User": {
        query: `CREATE TABLE User (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    join_date DATE NOT NULL
);`,
        columns: ["name", "email", "password", "join_date"]
    },
    "Content": {
        query: `CREATE TABLE Content (
    content_id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    release_year INTEGER,
    duration INTEGER
);`,
        columns: ["title", "type", "release_year", "duration"]
    },
    "Subscription": {
        query: `CREATE TABLE Subscription (
    subscription_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    plan_id INTEGER NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    status TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES User(user_id),
    FOREIGN KEY (plan_id) REFERENCES Subscription_Plan(plan_id)
);`,
        columns: ["user_id", "plan_id", "start_date", "end_date", "status"]
    },
    "Device": {
        query: `CREATE TABLE Device (
    device_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    device_type TEXT NOT NULL,
    last_login DATE,
    FOREIGN KEY (user_id) REFERENCES User(user_id)
);`,
        columns: ["user_id", "device_type", "last_login"]
    },
    "Viewing_History": {
        query: `CREATE TABLE Viewing_History (
    history_id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content_id INTEGER NOT NULL,
    watch_date DATE NOT NULL,
    watch_duration INTEGER,
    FOREIGN KEY (user_id) REFERENCES User(user_id),
    FOREIGN KEY (content_id) REFERENCES Content(content_id)
);`,
        columns: ["user_id", "content_id", "watch_date", "watch_duration"]
    },
    "Payment": {
        query: `CREATE TABLE Payment (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    subscription_id INTEGER NOT NULL,
    payment_date DATE NOT NULL,
    amount REAL NOT NULL,
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    FOREIGN KEY (subscription_id) REFERENCES Subscription(subscription_id)
);`,
        columns: ["subscription_id", "payment_date", "amount", "payment_method", "payment_status"]
    }
};

// Track loaded tables
let loadedTables = new Set();

// Initialize on page load
document.addEventListener('DOMContentLoaded', initializeSidebar);

// Initialize Sidebar
function initializeSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.innerHTML = '';

    Object.keys(tables).forEach(tableName => {
        const tableItem = document.createElement('div');
        tableItem.className = 'table-item';
        tableItem.innerHTML = `
            <div class="table-header" onclick="toggleDropdown(this)">
                <span id="status-${tableName}">
                    ${tableName}
                    <span class="loaded-badge hidden" id="badge-${tableName}">[Loaded]</span>
                </span>
                <span class="dropdown-arrow">▼</span>
            </div>
            <div class="dropdown-content">
                <button onclick="createTable('${tableName}')" title="Generate CREATE TABLE query">
                    + CREATE TABLE
                </button>
                <button onclick="loadData('${tableName}')" title="Load sample records">
                    LOAD DATA
                </button>
                <button onclick="dropTable('${tableName}')" class="delete-btn" title="Generate DROP TABLE query">
                    DROP TABLE
                </button>
            </div>
        `;
        sidebar.appendChild(tableItem);
    });
}

// Toggle Dropdown
function toggleDropdown(headerElement) {
    const tableItem = headerElement.parentElement;
    tableItem.classList.toggle('active');
}

// Create Table - Write CREATE TABLE query to editor
function createTable(tableName) {
    const editor = document.getElementById('editor');
    editor.value = tables[tableName].query;
    editor.focus();
    showToast('CREATE TABLE query prepared for ' + tableName);
}

// Drop Table - Write DROP TABLE query to editor
function dropTable(tableName) {
    const editor = document.getElementById('editor');
    editor.value = 'DROP TABLE IF EXISTS "' + tableName + '";';
    editor.focus();
    showToast('DROP TABLE query prepared for ' + tableName);
}

// Load Data - Generate 10k records and load into database
async function loadData(tableName) {
    if (loadedTables.has(tableName)) {
        showToast('WARNING: ' + tableName + ' is already loaded!');
        return;
    }

    showToast('Generating 10,000 records for ' + tableName + '...');
    
    try {
        const response = await fetch('/load/' + tableName, { method: 'POST' });
        const result = await response.json();
        
        if (result.status === 'success') {
            loadedTables.add(tableName);
            updateLoadedBadge(tableName);
            
            // Close first toast and show success message
            closeToast();
            showToast('Data loaded in ' + tableName);
            
            // Auto-load SELECT query
            const editor = document.getElementById('editor');
            editor.value = 'SELECT * FROM "' + tableName + '" LIMIT 100;';
            
        } else {
            showToast('ERROR: ' + result.message);
        }
    } catch (error) {
        showToast('ERROR: ' + error.message);
    }
}

// Update loaded badge visibility
function updateLoadedBadge(tableName) {
    const badge = document.getElementById('badge-' + tableName);
    if (badge) {
        badge.classList.remove('hidden');
    }
}

// Execute Query
async function runQuery() {
    const query = document.getElementById('editor').value.trim();
    
    // Clear previous results
    const resultArea = document.getElementById('resultArea');
    resultArea.classList.add('hidden');
    const table = document.getElementById('resTable');
    table.innerHTML = '';
    
    if (!query) {
        showToast('WARNING: Please enter a query');
        return;
    }

    showToast('Executing query...');
    
    try {
        const response = await fetch('/execute', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: query })
        });
        const result = await response.json();
        
        if (result.status === 'success') {
            // Check if it's a DROP TABLE query
            const dropMatch = query.match(/DROP\s+TABLE\s+IF\s+EXISTS\s+"?(\w+)"?/i);
            if (dropMatch) {
                const droppedTable = dropMatch[1];
                if (loadedTables.has(droppedTable)) {
                    loadedTables.delete(droppedTable);
                    const badge = document.getElementById('badge-' + droppedTable);
                    if (badge) {
                        badge.classList.add('hidden');
                    }
                }
            }
            
            if (result.data && result.columns) {
                displayResults(result.columns, result.data, result.data.length);
                closeToast();
                showToast('Query executed');
            } else {
                closeToast();
                showToast('Query executed successfully');
            }
        } else {
            showToast('ERROR: ' + result.message);
        }
    } catch (error) {
        showToast('ERROR: ' + error.message);
    }
}

// Display Results in Table
function displayResults(cols, rows, rowCount) {
    const container = document.getElementById('resultArea');
    const table = document.getElementById('resTable');
    container.classList.remove('hidden');
    
    // Update label to show row count
    const label = container.querySelector('label');
    if (label) {
        label.textContent = 'Results [showing ' + rowCount + ' rows]';
    }
    
    let html = '<thead><tr>';
    cols.forEach(col => html += '<th>' + col + '</th>');
    html += '</tr></thead><tbody>';
    
    rows.forEach(row => {
        html += '<tr>';
        cols.forEach(col => {
            const value = row[col] !== null ? row[col] : '';
            html += '<td>' + escapeHtml(value) + '</td>';
        });
        html += '</tr>';
    });
    
    table.innerHTML = html + '</tbody>';
}

// Save Query as .txt or .sql
function saveQuery() {
    const query = document.getElementById('editor').value;
    
    if (!query.trim()) {
        showToast('WARNING: Editor is empty');
        return;
    }

    // Create a dropdown menu for format selection
    const format = confirm('Save as .sql file?\n\nClick OK for .sql\nClick Cancel for .txt');
    const filename = 'query.' + (format ? 'sql' : 'txt');
    const blob = new Blob([query], { type: 'text/plain' });
    downloadBlob(blob, filename);
}

// Upload Query File
function uploadQuery(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const content = e.target.result;
        document.getElementById('editor').value = content;
        showToast('Query loaded from ' + file.name);
    };
    reader.readAsText(file);
    event.target.value = '';
}

// Clear Editor
function clearEditor() {
    if (confirm('Clear the editor?')) {
        document.getElementById('editor').value = '';
        showToast('Editor cleared');
    }
}

// Download Results as CSV
function downloadAsCSV() {
    const table = document.getElementById('resTable');
    const rows = table.querySelectorAll('tr');
    
    if (rows.length === 0) {
        showToast('WARNING: No results to download');
        return;
    }

    let csv = [];
    rows.forEach(row => {
        const cells = row.querySelectorAll('th, td');
        const rowData = Array.from(cells).map(cell => {
            const text = cell.textContent.trim();
            return '"' + text.replace(/"/g, '""') + '"';
        });
        csv.push(rowData.join(','));
    });

    const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
    downloadBlob(blob, 'results_' + Date.now() + '.csv');
    showToast('Downloaded as CSV');
}

// Download Results as PNG
async function downloadAsImage() {
    const table = document.getElementById('resTable');
    
    if (table.rows.length === 0) {
        showToast('WARNING: No results to download');
        return;
    }

    try {
        showToast('Generating PNG...');
        const canvas = await html2canvas(table, {
            backgroundColor: '#ffffff',
            scale: 2
        });
        
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = 'results_' + Date.now() + '.png';
        link.click();
        
        closeToast();
        showToast('Downloaded as PNG');
    } catch (error) {
        showToast('ERROR: ' + error.message);
    }
}

// Helper function to download blob
function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

// YouTube-style Toast Notification
function showToast(msg) {
    const toast = document.getElementById('toast');
    const msgElement = document.getElementById('tMsg');
    const pBar = document.getElementById('pBar');
    
    msgElement.textContent = msg;
    toast.classList.add('show');
    
    // Reset progress bar
    pBar.style.transition = 'none';
    pBar.style.width = '100%';
    
    // Trigger animation
    setTimeout(() => {
        pBar.style.transition = 'width 3s linear';
        pBar.style.width = '0%';
    }, 10);
    
    // Hide after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Close Toast manually
function closeToast() {
    document.getElementById('toast').classList.remove('show');
}

// HTML Escape for security
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, m => map[m]);
}
