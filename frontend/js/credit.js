// 전역 변수로 차트 인스턴스를 관리하여, 새로 그릴 때 이전 차트를 파괴하기 위함
let creditChartInstance = null;

// 페이지가 완전히 로드되면 자동으로 실행
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadCreditPageData(null); // 처음에는 '전체' 내역을 불러옴
});

/**
 * 서버에 신용등급 데이터를 요청하고 화면 전체를 업데이트하는 메인 함수
 * @param {string | null} selectedMonth - 'YYYY-MM' 형식의 월 또는 null
 */
async function loadCreditPageData(selectedMonth) {
    const studentName = '손예지'; // 테스트용 이름
    const tbody = document.getElementById('credit-log-body');
    if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="no-credit-logs">데이터를 불러오는 중입니다...</td></tr>';

    try {
        // 헤더 정보 요청
        const dashboardRes = await fetch('/api/dashboard-info', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentName })
        });
        const dashboardData = await dashboardRes.json();
        if (dashboardData.success) {
            updateHeader(dashboardData);
        }

        // 신용등급 정보 요청
        const creditRes = await fetch('/api/credit-info', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentName, month: selectedMonth })
        });
        const creditData = await creditRes.json();
        
        if (creditData.success) {
            document.getElementById('student-name-display').textContent = studentName;
            renderMonthButtons(creditData.availableMonths, selectedMonth);
            renderCreditLogTable(creditData.creditLogs);
            renderCreditChart(creditData.monthlyMaxScoresData);
        } else {
            console.error('신용등급 데이터 로딩 실패:', creditData.message);
            if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="no-credit-logs">데이터 로딩에 실패했습니다.</td></tr>';
        }

    } catch (error) {
        console.error('신용등급 페이지 데이터 로딩 중 에러:', error);
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="no-credit-logs">서버와 통신 중 오류가 발생했습니다.</td></tr>';
    }
}

function updateHeader(data) {
    document.getElementById('today-date-display').textContent = data.todayDate;
    document.getElementById('credit-score-display').textContent = data.creditScore;
    document.getElementById('current-balance-display').textContent = data.currentBalanceFormatted.split(' ')[0];
}

function renderMonthButtons(availableMonths, selectedMonth) {
    const container = document.getElementById('month-filter-buttons');
    if (!container) return;
    container.innerHTML = '';

    const allButton = document.createElement('button');
    allButton.className = 'month-button';
    allButton.textContent = '전체';
    allButton.dataset.month = '';
    if (!selectedMonth) allButton.classList.add('active');
    container.appendChild(allButton);

    availableMonths.forEach(month => {
        const monthButton = document.createElement('button');
        monthButton.className = 'month-button';
        monthButton.textContent = month;
        monthButton.dataset.month = month;
        if (selectedMonth === month) monthButton.classList.add('active');
        container.appendChild(monthButton);
    });
}

function renderCreditLogTable(logs) {
    const tbody = document.getElementById('credit-log-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (logs && logs.length > 0) {
        logs.forEach((log, index) => {
            const row = document.createElement('tr');
            const scoreChangeClass = log.scoreChange > 0 ? 'score-plus' : (log.scoreChange < 0 ? 'score-minus' : '');
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${log.standardDateStr}</td>
                <td>${log.submissionType}</td>
                <td>${log.result}</td>
                <td class="${scoreChangeClass}">${log.scoreChange > 0 ? '+' : ''}${log.scoreChange}</td>
                <td class="cumulative-score">${log.cumulativeScore}</td>
            `;
            tbody.appendChild(row);
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="6" class="no-credit-logs">선택 기간의 신용 변동 기록이 없습니다.</td></tr>';
    }
}

function renderCreditChart(chartData) {
    const ctx = document.getElementById('creditScoreChart');
    if (!ctx) return;
    if (creditChartInstance) {
        creditChartInstance.destroy(); // 이전 차트가 있으면 파괴
    }

    const sortedMonths = Object.keys(chartData).sort();
    if (sortedMonths.length === 0) {
        ctx.parentElement.innerHTML = '<p class="no-credit-logs">그래프를 표시할 데이터가 없습니다.</p>';
        return;
    }

    const labels = sortedMonths.map(month => month);
    const dataPoints = sortedMonths.map(month => chartData[month]);

    creditChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: '월별 최고 신용 점수',
                data: dataPoints,
                borderColor: 'rgb(54, 162, 235)',
                tension: 0.1,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { min: 0, max: 100 } },
            plugins: {
                legend: { display: false },
                title: { display: true, text: '월별 최고 신용 점수 변화' }
            }
        }
    });
}

function setupEventListeners() {
    document.getElementById('back-to-dashboard')?.addEventListener('click', () => { window.location.href = '/dashboard'; });
    document.getElementById('logout-button')?.addEventListener('click', () => {
        alert('로그아웃 되었습니다.');
        window.location.href = '/login';
    });
    document.getElementById('month-filter-buttons')?.addEventListener('click', (event) => {
        if (event.target.tagName === 'BUTTON') {
            const selectedMonth = event.target.dataset.month || null;
            loadCreditPageData(selectedMonth);
        }
    });
}