// --- SIMULATION DATA MODULE ---
// This data would be exported from a real SAM (System Advisor Model) simulation.
// For this prototype, we've pre-calculated it.
const PUMP_LOAD = 43; // Constant 43 kW load

function generateData(solarProfile) {
    let data = [];
    let batterySOC = 100; // Start with a full battery
    const batteryCapacity = 300; // kWh
    const chargeEfficiency = 0.95;
    const dischargeEfficiency = 0.90;

    for (let hour = 0; hour < 24; hour++) {
        const solarOutput = solarProfile[hour];
        let energyFromSolarToPump = Math.min(solarOutput, PUMP_LOAD);
        let excessSolar = solarOutput - energyFromSolarToPump;
        let neededFromBattery = PUMP_LOAD - energyFromSolarToPump;
        
        let batteryPower = 0; // Positive for charging, negative for discharging

        if (excessSolar > 0) {
            // Charge battery with excess solar
            let chargeAmount = Math.min(excessSolar * chargeEfficiency, (100 - batterySOC) / 100 * batteryCapacity);
            batterySOC += (chargeAmount / batteryCapacity) * 100;
            batteryPower = excessSolar; // Show power going into battery system
        } else if (neededFromBattery > 0) {
            // Discharge battery to meet pump load
            let dischargeAmount = Math.min(neededFromBattery / dischargeEfficiency, batterySOC / 100 * batteryCapacity);
            batterySOC -= (dischargeAmount / batteryCapacity) * 100;
            batteryPower = -neededFromBattery; // Show power coming from battery
        }
        
        batterySOC = Math.max(0, Math.min(100, batterySOC));

        data.push({
            hour,
            solarOutput: parseFloat(solarOutput.toFixed(1)),
            pumpLoad: PUMP_LOAD,
            batterySOC: parseFloat(batterySOC.toFixed(1)),
            batteryPower: parseFloat(batteryPower.toFixed(1))
        });
    }
    return data;
}

const solarProfiles = {
    sunny: [0, 0, 0, 0, 0, 5, 25, 60, 100, 130, 145, 150, 148, 135, 110, 80, 50, 15, 0, 0, 0, 0, 0, 0],
    cloudy: [0, 0, 0, 0, 0, 2, 10, 25, 40, 55, 60, 65, 60, 50, 40, 30, 15, 5, 0, 0, 0, 0, 0, 0],
    monsoon: [0, 0, 0, 0, 0, 1, 5, 10, 15, 20, 18, 15, 12, 10, 8, 5, 2, 1, 0, 0, 0, 0, 0, 0]
};

const simulationData = {
    sunny: generateData(solarProfiles.sunny),
    cloudy: generateData(solarProfiles.cloudy),
    monsoon: generateData(solarProfiles.monsoon)
};

// --- CHART & DASHBOARD LOGIC ---
document.addEventListener('DOMContentLoaded', () => {
    // Element references
    const timeSlider = document.getElementById('time-slider');
    const timeDisplay = document.getElementById('time-display');
    const weatherButtons = document.getElementById('weather-buttons').children;
    
    // Schematic elements
    const flowSolarPump = document.getElementById('flow-solar-pump');
    const flowSolarBattery = document.getElementById('flow-solar-battery');
    const flowBatteryPump = document.getElementById('flow-battery-pump');
    const solarOutputLabel = document.getElementById('solar-output-label');
    const pumpStatusLabel = document.getElementById('pump-status-label');
    const pumpIconBg = document.getElementById('pump-icon-bg');
    const batteryStatusLabel = document.getElementById('battery-status-label');

    // Data metric elements
    const batterySocDisplay = document.getElementById('battery-soc-display');
    const batterySocBar = document.getElementById('battery-soc-bar');
    const metricSolar = document.getElementById('metric-solar');
    const metricPump = document.getElementById('metric-pump');
    const metricBattery = document.getElementById('metric-battery');

    // Chart.js instance
    const ctx = document.getElementById('performance-chart').getContext('2d');
    let performanceChart;
    
    let currentState = {
        weather: 'sunny',
        hour: 0
    };

    function initializeChart(weather) {
        const data = simulationData[weather];
        const labels = data.map(d => `${d.hour.toString().padStart(2, '0')}:00`);

        if (performanceChart) {
            performanceChart.destroy();
        }

        performanceChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Battery SOC (%)',
                        data: data.map(d => d.batterySOC),
                        borderColor: '#34D399',
                        backgroundColor: 'rgba(52, 211, 153, 0.1)',
                        yAxisID: 'y1',
                        tension: 0.4,
                        fill: true,
                    },
                    {
                        label: 'Solar Output (kW)',
                        data: data.map(d => d.solarOutput),
                        borderColor: '#FBBF24',
                        backgroundColor: 'transparent',
                        yAxisID: 'y',
                        tension: 0.4,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: { display: true, text: 'Power (kW)', color: '#E5E7EB'},
                        grid: { color: 'rgba(255, 255, 255, 0.1)'},
                        ticks: { color: '#E5E7EB' }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        min: 0,
                        max: 100,
                        title: { display: true, text: 'Battery SOC (%)', color: '#E5E7EB' },
                        grid: { drawOnChartArea: false, },
                        ticks: { color: '#E5E7EB' }
                    },
                    x: {
                        grid: { color: 'rgba(255, 255, 255, 0.1)'},
                        ticks: { color: '#E5E7EB' }
                    }
                },
                plugins: {
                    legend: { labels: { color: '#E5E7EB' } }
                },
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
            }
        });
    }

    function updateDashboard() {
        const data = simulationData[currentState.weather][currentState.hour];

        // Update time display
        timeDisplay.textContent = `${currentState.hour.toString().padStart(2, '0')}:00`;

        // Update live metrics
        metricSolar.textContent = `${data.solarOutput} kW`;
        metricPump.textContent = `${data.pumpLoad} kW`;
        metricBattery.textContent = `${data.batteryPower} kW (${data.batteryPower > 0 ? 'Charge' : data.batteryPower < 0 ? 'Discharge' : 'Idle'})`;

        // Update schematic labels
        solarOutputLabel.textContent = `${data.solarOutput} kW`;
        pumpStatusLabel.textContent = 'ON'; // Always on
        pumpIconBg.classList.remove('border-red-500', 'bg-red-500/20');
        pumpIconBg.classList.add('border-emerald-500', 'bg-emerald-500/20');
        pumpStatusLabel.classList.remove('text-red-400');
        pumpStatusLabel.classList.add('text-emerald-400');
        
        if (data.batteryPower > 0) {
             batteryStatusLabel.textContent = 'CHARGING';
             batteryStatusLabel.classList.remove('text-blue-400', 'text-gray-400');
             batteryStatusLabel.classList.add('text-emerald-400');
        } else if (data.batteryPower < 0) {
             batteryStatusLabel.textContent = 'DISCHARGING';
             batteryStatusLabel.classList.remove('text-emerald-400', 'text-gray-400');
             batteryStatusLabel.classList.add('text-blue-400');
        } else {
             batteryStatusLabel.textContent = 'IDLE';
             batteryStatusLabel.classList.remove('text-emerald-400', 'text-blue-400');
             batteryStatusLabel.classList.add('text-gray-400');
        }
        
        // Update Battery SOC display
        batterySocDisplay.textContent = `${Math.round(data.batterySOC)}%`;
        batterySocBar.style.width = `${data.batterySOC}%`;
        if(data.batterySOC > 50) {
            batterySocBar.style.backgroundColor = '#10B981';
            batterySocDisplay.style.color = '#34D399';
        } else if (data.batterySOC > 20) {
            batterySocBar.style.backgroundColor = '#FBBF24';
            batterySocDisplay.style.color = '#FCD34D';
        } else {
            batterySocBar.style.backgroundColor = '#EF4444';
            batterySocDisplay.style.color = '#F87171';
        }

        // Update schematic power flows
        const solarToPumpPower = Math.min(data.solarOutput, data.pumpLoad);
        const solarToBatteryPower = data.batteryPower > 0 ? data.batteryPower : 0;
        const batteryToPumpPower = data.batteryPower < 0 ? Math.abs(data.batteryPower) : 0;

        flowSolarPump.style.opacity = solarToPumpPower > 1 ? '1' : '0';
        flowSolarPump.style.strokeWidth = 2 + (solarToPumpPower / PUMP_LOAD) * 4;

        flowSolarBattery.style.opacity = solarToBatteryPower > 1 ? '1' : '0';
        flowSolarBattery.style.strokeWidth = 2 + (solarToBatteryPower / 150) * 4;
        
        flowBatteryPump.style.opacity = batteryToPumpPower > 1 ? '1' : '0';
        flowBatteryPump.style.strokeWidth = 2 + (batteryToPumpPower / PUMP_LOAD) * 4;
        
        [flowSolarPump, flowSolarBattery, flowBatteryPump].forEach(el => {
            if (el.style.opacity === '1') el.classList.add('power-flow');
            else el.classList.remove('power-flow');
        });
    }

    // Event Listeners
    timeSlider.addEventListener('input', (e) => {
        currentState.hour = parseInt(e.target.value);
        updateDashboard();
    });

    Array.from(weatherButtons).forEach(button => {
        button.addEventListener('click', (e) => {
            currentState.weather = e.target.id.replace('btn-', '');
            Array.from(weatherButtons).forEach(btn => {
                btn.classList.remove('btn-active');
                btn.classList.add('btn-inactive');
            });
            e.target.classList.add('btn-active');
            e.target.classList.remove('btn-inactive');
            
            initializeChart(currentState.weather);
            updateDashboard();
        });
    });

    // Initial Load
    initializeChart(currentState.weather);
    updateDashboard();
});

// Load CSV data
Papa.parse("data.csv", {
    download: true,
    header: true,   // assumes first row is column headers
    complete: function(results) {
        console.log("CSV Loaded:", results.data);

        // Example: if your CSV has columns like Hour, Sunny, Cloudy, Monsoon
        const solarProfiles = {
            sunny: results.data.map(row => parseFloat(row.Sunny)),
            cloudy: results.data.map(row => parseFloat(row.Cloudy)),
            monsoon: results.data.map(row => parseFloat(row.Monsoon))
        };

        // Now re-generate simulation data with the CSV values
        const simulationData = {
            sunny: generateData(solarProfiles.sunny),
            cloudy: generateData(solarProfiles.cloudy),
            monsoon: generateData(solarProfiles.monsoon)
        };

        // Initialize the dashboard after data is ready
        initializeChart("sunny");
        updateDashboard();
    }
});
