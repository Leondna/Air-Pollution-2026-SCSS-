// ============================================
// Air Pollution Simulator - JavaScript
// Secondary 3-4 Chemistry
// ============================================

// Global state variables
let state = {
    vehicles: 0,
    volcanic: 0,
    power: 0,
    factories: 0,
    lightning: 0,
    chemical: 0,
    farms: 0
};

// Pollutant values
let pollutants = {
    CO: 0,
    SO2: 0,
    NOx: 0,
    UHC: 0,
    CH4: 0,
    O3: 0
};

// Ozone history for line chart (last 60 points)
let ozoneHistory = [];
const MAX_HISTORY = 60;

// Action log
let actionLog = [];
const MAX_LOG_ENTRIES = 200;

// Start time for relative timestamps
const startTime = Date.now();

// Canvas contexts
let barCtx, lineCtx;

// ============================================
// Initialization
// ============================================
document.addEventListener('DOMContentLoaded', function() {
    // Initialize canvas contexts
    barCtx = document.getElementById('bar-chart').getContext('2d');
    lineCtx = document.getElementById('line-chart').getContext('2d');
    
    // Attach event listeners to all sliders
    const sliders = ['vehicles', 'volcanic', 'power', 'factories', 'lightning', 'chemical', 'farms'];
    sliders.forEach(id => {
        const slider = document.getElementById(id);
        const valueDisplay = document.getElementById(id + '-val');
        
        // Update on input (real-time)
        slider.addEventListener('input', function() {
            valueDisplay.textContent = this.value;
            state[id] = parseInt(this.value);
            updateSimulation('🎚️', `${capitalize(id)} set to ${this.value}`);
        });
        
        // Also handle change event for accessibility
        slider.addEventListener('change', function() {
            valueDisplay.textContent = this.value;
            state[id] = parseInt(this.value);
        });
    });
    
    // Reset button
    document.getElementById('reset-btn').addEventListener('click', resetSimulation);
    
    // Random button
    document.getElementById('random-btn').addEventListener('click', randomScenario);
    
    // Show working toggle
    document.getElementById('show-working').addEventListener('change', function() {
        const workingDisplay = document.getElementById('working-display');
        workingDisplay.style.display = this.checked ? 'block' : 'none';
        if (this.checked) {
            updateWorkingDisplay();
        }
    });
    
    // Clear log button
    document.getElementById('clear-log-btn').addEventListener('click', clearLog);
    
    // Initial render
    updateSimulation('🚀', 'Simulation started');
});

// ============================================
// Core Simulation Logic
// ============================================

/**
 * Calculate pollutants based on current state
 * Uses formulas specified in requirements
 */
function calculatePollutants() {
    // CO = 2.0 * Vehicles
    pollutants.CO = 2.0 * state.vehicles;
    
    // SO2 = 3.0 * Volcanic + 2.5 * PowerStations + 1.8 * Factories
    pollutants.SO2 = 3.0 * state.volcanic + 2.5 * state.power + 1.8 * state.factories;
    
    // NOx = 2.2 * Vehicles + 1.6 * Lightning
    pollutants.NOx = 2.2 * state.vehicles + 1.6 * state.lightning;
    
    // UHC = 1.9 * Vehicles + 2.4 * ChemicalPlants
    pollutants.UHC = 1.9 * state.vehicles + 2.4 * state.chemical;
    
    // CH4 = 2.7 * Farms
    pollutants.CH4 = 2.7 * state.farms;
    
    // O3 = k * NOx * UHC / (NOx + UHC + 1), k = 0.08
    const k = 0.08;
    pollutants.O3 = k * pollutants.NOx * pollutants.UHC / (pollutants.NOx + pollutants.UHC + 1);
}

/**
 * Update entire simulation
 * @param {string} actionSymbol - Emoji symbol for action type
 * @param {string} actionDesc - Description of action
 */
function updateSimulation(actionSymbol, actionDesc) {
    // Calculate pollutants
    calculatePollutants();
    
    // Update ozone history
    ozoneHistory.push(pollutants.O3);
    if (ozoneHistory.length > MAX_HISTORY) {
        ozoneHistory.shift(); // Remove oldest
    }
    
    // Update displays
    updatePollutantCards();
    updateCharts();
    updateDescription();
    
    // Update working display if visible
    if (document.getElementById('show-working').checked) {
        updateWorkingDisplay();
    }
    
    // Log action
    logAction(actionSymbol, actionDesc);
}

/**
 * Update pollutant card displays with color coding
 */
function updatePollutantCards() {
    // Update values
    document.getElementById('co-value').textContent = Math.round(pollutants.CO);
    document.getElementById('so2-value').textContent = Math.round(pollutants.SO2);
    document.getElementById('nox-value').textContent = Math.round(pollutants.NOx);
    document.getElementById('uhc-value').textContent = Math.round(pollutants.UHC);
    document.getElementById('ch4-value').textContent = Math.round(pollutants.CH4);
    document.getElementById('o3-value').textContent = pollutants.O3.toFixed(1);
    
    // Apply color coding based on thresholds
    applyColorCoding('co-card', pollutants.CO, 50, 150);
    applyColorCoding('so2-card', pollutants.SO2, 100, 300);
    applyColorCoding('nox-card', pollutants.NOx, 80, 200);
    applyColorCoding('uhc-card', pollutants.UHC, 80, 200);
    applyColorCoding('ch4-card', pollutants.CH4, 100, 200);
    applyColorCoding('o3-card', pollutants.O3, 5, 15);
}

/**
 * Apply color coding to pollutant cards
 * @param {string} cardId - ID of card element
 * @param {number} value - Current pollutant value
 * @param {number} mediumThreshold - Threshold for medium level
 * @param {number} highThreshold - Threshold for high level
 */
function applyColorCoding(cardId, value, mediumThreshold, highThreshold) {
    const card = document.getElementById(cardId);
    card.classList.remove('low', 'medium', 'high');
    
    if (value < mediumThreshold) {
        card.classList.add('low');
    } else if (value < highThreshold) {
        card.classList.add('medium');
    } else {
        card.classList.add('high');
    }
}

/**
 * Update both charts (bar and line)
 */
function updateCharts() {
    drawBarChart();
    drawLineChart();
}

/**
 * Draw bar chart for pollutant concentrations
 */
function drawBarChart() {
    const canvas = document.getElementById('bar-chart');
    const ctx = barCtx;
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Data
    const labels = ['CO', 'SO₂', 'NOₓ', 'UHC', 'CH₄'];
    const values = [
        pollutants.CO,
        pollutants.SO2,
        pollutants.NOx,
        pollutants.UHC,
        pollutants.CH4
    ];
    const colors = ['#ff6384', '#36a2eb', '#ffce56', '#4bc0c0', '#9966ff'];
    
    // Chart dimensions
    const padding = 40;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    
    // Find max value for scaling
    const maxValue = Math.max(...values, 100); // Minimum scale of 100
    
    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();
    
    // Draw bars
    const barWidth = chartWidth / labels.length * 0.7;
    const barSpacing = chartWidth / labels.length;
    
    values.forEach((value, i) => {
        const barHeight = (value / maxValue) * chartHeight;
        const x = padding + i * barSpacing + (barSpacing - barWidth) / 2;
        const y = height - padding - barHeight;
        
        // Draw bar with gradient
        const gradient = ctx.createLinearGradient(x, y, x, height - padding);
        gradient.addColorStop(0, colors[i]);
        gradient.addColorStop(1, colors[i] + '80');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, barWidth, barHeight);
        
        // Draw value on top of bar
        ctx.fillStyle = '#333';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(Math.round(value), x + barWidth / 2, y - 5);
        
        // Draw label
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        ctx.fillText(labels[i], x + barWidth / 2, height - padding + 20);
    });
    
    // Draw y-axis labels
    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const value = (maxValue / 5) * i;
        const y = height - padding - (chartHeight / 5) * i;
        ctx.fillText(Math.round(value), padding - 10, y + 3);
    }
    
    // Y-axis label
    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Concentration (units)', 0, 0);
    ctx.restore();
}

/**
 * Draw line chart for ozone history
 */
function drawLineChart() {
    const canvas = document.getElementById('line-chart');
    const ctx = lineCtx;
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Chart dimensions
    const padding = 40;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    
    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(width - padding, height - padding);
    ctx.stroke();
    
    // If no data, show message
    if (ozoneHistory.length === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('No data yet', width / 2, height / 2);
        return;
    }
    
    // Find max value for scaling
    const maxValue = Math.max(...ozoneHistory, 10); // Minimum scale of 10
    
    // Draw line
    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    ozoneHistory.forEach((value, i) => {
        const x = padding + (i / (MAX_HISTORY - 1)) * chartWidth;
        const y = height - padding - (value / maxValue) * chartHeight;
        
        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
    
    // Draw points
    ctx.fillStyle = '#e74c3c';
    ozoneHistory.forEach((value, i) => {
        const x = padding + (i / (MAX_HISTORY - 1)) * chartWidth;
        const y = height - padding - (value / maxValue) * chartHeight;
        
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
    });
    
    // Draw y-axis labels
    ctx.fillStyle = '#666';
    ctx.font = '10px Arial';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 5; i++) {
        const value = (maxValue / 5) * i;
        const y = height - padding - (chartHeight / 5) * i;
        ctx.fillText(value.toFixed(1), padding - 10, y + 3);
    }
    
    // Y-axis label
    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('O₃ (units)', 0, 0);
    ctx.restore();
    
    // X-axis label
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Time (last 60 changes)', width / 2, height - 10);
}

/**
 * Update description panel based on pollution levels
 */
function updateDescription() {
    const descContent = document.getElementById('description-content');
    
    // Calculate total pollution score
    const totalScore = pollutants.CO + pollutants.SO2 + pollutants.NOx + pollutants.UHC + pollutants.CH4;
    
    let description = '';
    
    if (totalScore === 0) {
        description = '✅ <strong>Excellent Air Quality:</strong> All pollution sources are at zero. The air is clean and safe to breathe.';
    } else if (totalScore < 200) {
        description = '🟢 <strong>Good Air Quality:</strong> Low levels of pollutants detected. Air quality is generally acceptable for most people.';
    } else if (totalScore < 500) {
        description = '🟡 <strong>Moderate Air Quality:</strong> Moderate pollution levels. Sensitive groups (children, elderly, asthmatics) may experience minor respiratory symptoms.';
    } else if (totalScore < 1000) {
        description = '🟠 <strong>Unhealthy Air Quality:</strong> High pollution levels. Everyone may begin to experience health effects. Sensitive groups should limit outdoor activities.';
    } else {
        description = '🔴 <strong>Hazardous Air Quality:</strong> Very high pollution levels. Health alert! Everyone should avoid outdoor activities. Serious health effects for all populations.';
    }
    
    // Add specific pollutant warnings
    description += '<br><br><strong>Key Concerns:</strong><ul style="margin: 8px 0; padding-left: 20px;">';
    
    if (pollutants.CO > 150) {
        description += '<li><strong>CO (Carbon Monoxide):</strong> High levels can reduce oxygen delivery to organs and tissues, causing headaches and dizziness.</li>';
    }
    
    if (pollutants.SO2 > 300) {
        description += '<li><strong>SO₂ (Sulfur Dioxide):</strong> High levels irritate airways, trigger asthma attacks, and contribute to acid rain.</li>';
    }
    
    if (pollutants.NOx > 200) {
        description += '<li><strong>NOₓ (Nitrogen Oxides):</strong> High levels inflame airways, reduce immunity to lung infections, and form ground-level ozone.</li>';
    }
    
    if (pollutants.UHC > 200) {
        description += '<li><strong>UHC (Unburnt Hydrocarbons):</strong> High levels contribute to smog formation and can be carcinogenic.</li>';
    }
    
    if (pollutants.CH4 > 200) {
        description += '<li><strong>CH₄ (Methane):</strong> Potent greenhouse gas contributing to climate change.</li>';
    }
    
    if (pollutants.O3 > 15) {
        description += '<li><strong>O₃ (Ozone):</strong> High ground-level ozone causes respiratory irritation, coughing, and reduced lung function.</li>';
    }
    
    description += '</ul>';
    
    descContent.innerHTML = description;
}

/**
 * Update working display with calculation steps
 */
function updateWorkingDisplay() {
    const workingContent = document.getElementById('working-content');
    
    let working = '';
    
    working += `<strong>CO Calculation:</strong><br>`;
    working += `CO = 2.0 × Vehicles<br>`;
    working += `CO = 2.0 × ${state.vehicles} = ${pollutants.CO.toFixed(1)}<br><br>`;
    
    working += `<strong>SO₂ Calculation:</strong><br>`;
    working += `SO₂ = 3.0 × Volcanic + 2.5 × Power + 1.8 × Factories<br>`;
    working += `SO₂ = 3.0 × ${state.volcanic} + 2.5 × ${state.power} + 1.8 × ${state.factories}<br>`;
    working += `SO₂ = ${(3.0 * state.volcanic).toFixed(1)} + ${(2.5 * state.power).toFixed(1)} + ${(1.8 * state.factories).toFixed(1)} = ${pollutants.SO2.toFixed(1)}<br><br>`;
    
    working += `<strong>NOₓ Calculation:</strong><br>`;
    working += `NOₓ = 2.2 × Vehicles + 1.6 × Lightning<br>`;
    working += `NOₓ = 2.2 × ${state.vehicles} + 1.6 × ${state.lightning}<br>`;
    working += `NOₓ = ${(2.2 * state.vehicles).toFixed(1)} + ${(1.6 * state.lightning).toFixed(1)} = ${pollutants.NOx.toFixed(1)}<br><br>`;
    
    working += `<strong>UHC Calculation:</strong><br>`;
    working += `UHC = 1.9 × Vehicles + 2.4 × Chemical<br>`;
    working += `UHC = 1.9 × ${state.vehicles} + 2.4 × ${state.chemical}<br>`;
    working += `UHC = ${(1.9 * state.vehicles).toFixed(1)} + ${(2.4 * state.chemical).toFixed(1)} = ${pollutants.UHC.toFixed(1)}<br><br>`;
    
    working += `<strong>CH₄ Calculation:</strong><br>`;
    working += `CH₄ = 2.7 × Farms<br>`;
    working += `CH₄ = 2.7 × ${state.farms} = ${pollutants.CH4.toFixed(1)}<br><br>`;
    
    working += `<strong>O₃ Calculation:</strong><br>`;
    working += `O₃ = k × NOₓ × UHC / (NOₓ + UHC + 1), where k = 0.08<br>`;
    working += `O₃ = 0.08 × ${pollutants.NOx.toFixed(1)} × ${pollutants.UHC.toFixed(1)} / (${pollutants.NOx.toFixed(1)} + ${pollutants.UHC.toFixed(1)} + 1)<br>`;
    working += `O₃ = ${(0.08 * pollutants.NOx * pollutants.UHC).toFixed(2)} / ${(pollutants.NOx + pollutants.UHC + 1).toFixed(1)}<br>`;
    working += `O₃ = ${pollutants.O3.toFixed(2)}<br>`;
    
    workingContent.innerHTML = working;
}

/**
 * Log an action to the action log
 * @param {string} symbol - Emoji symbol for action
 * @param {string} description - Action description
 */
function logAction(symbol, description) {
    const timestamp = ((Date.now() - startTime) / 1000).toFixed(1);
    const entry = `[t=${timestamp}s] ${symbol} ${description} | CO=${Math.round(pollutants.CO)} SO₂=${Math.round(pollutants.SO2)} NOₓ=${Math.round(pollutants.NOx)} UHC=${Math.round(pollutants.UHC)} CH₄=${Math.round(pollutants.CH4)} O₃=${pollutants.O3.toFixed(1)}`;
    
    actionLog.push(entry);
    
    // Keep only last 200 entries
    if (actionLog.length > MAX_LOG_ENTRIES) {
        actionLog.shift();
    }
    
    // Update log display
    updateLogDisplay();
}

/**
 * Update the log display panel
 */
function updateLogDisplay() {
    const logContent = document.getElementById('log-content');
    
    // Display in reverse order (newest first)
    const reversedLog = [...actionLog].reverse();
    
    logContent.innerHTML = reversedLog.map(entry => 
        `<div class="log-entry">${entry}</div>`
    ).join('');
    
    // Auto-scroll to top (newest)
    logContent.scrollTop = 0;
}

/**
 * Reset all sliders to zero
 */
function resetSimulation() {
    const sliders = ['vehicles', 'volcanic', 'power', 'factories', 'lightning', 'chemical', 'farms'];
    
    sliders.forEach(id => {
        document.getElementById(id).value = 0;
        document.getElementById(id + '-val').textContent = '0';
        state[id] = 0;
    });
    
    updateSimulation('🔁', 'Reset all sources to zero');
}

/**
 * Generate random scenario
 */
function randomScenario() {
    const sliders = ['vehicles', 'volcanic', 'power', 'factories', 'lightning', 'chemical', 'farms'];
    
    sliders.forEach(id => {
        const randomValue = Math.floor(Math.random() * 101);
        document.getElementById(id).value = randomValue;
        document.getElementById(id + '-val').textContent = randomValue;
        state[id] = randomValue;
    });
    
    updateSimulation('🎲', 'Random scenario generated');
}

/**
 * Clear action log
 */
function clearLog() {
    actionLog = [];
    updateLogDisplay();
    logAction('🧹', 'Log cleared');
}

/**
 * Capitalize first letter of string
 * @param {string} str - Input string
 * @returns {string} Capitalized string
 */
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}