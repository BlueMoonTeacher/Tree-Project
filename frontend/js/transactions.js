// 페이지가 완전히 로드되면 자동으로 실행됩니다.
document.addEventListener('DOMContentLoaded', () => {
    // 1. 페이지에 필요한 고정 이벤트 리스너들을 먼저 설정합니다.
    setupEventListeners();
    // 2. 처음 페이지가 열릴 때는 '전체'(null) 내역을 불러옵니다.
    loadTransactionData(null); 
});

/**
 * 서버에 소비내역 데이터를 요청하고 화면 전체를 업데이트하는 메인 함수
 * @param {string | null} selectedMonth - 'YYYY-MM' 형식의 월 또는 전체를 의미하는 null
 */
async function loadTransactionData(selectedMonth) {
    // TODO: 나중에는 sessionStorage에서 로그인된 학생 이름을 가져와야 합니다.
    const studentName = '손예지'; // 지금은 테스트를 위해 이름 고정

    // --- 데이터를 채워 넣을 요소들을 미리 찾아둡니다. ---
    const studentNameDisplay = document.getElementById('student-name-display');
    const todayDateDisplay = document.getElementById('today-date-display');
    const creditScoreDisplay = document.getElementById('credit-score-display');
    const currentBalanceDisplay = document.getElementById('current-balance-display');
    
    // 로딩 중임을 표시 (선택 사항)
    const tbody = document.getElementById('transaction-list-body');
    if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="no-transactions">데이터를 불러오는 중입니다...</td></tr>';

    try {
        // 헤더 정보는 모든 페이지에서 필요하므로 먼저 요청합니다.
        const dashboardRes = await fetch('/api/dashboard-info', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentName })
        });
        const dashboardData = await dashboardRes.json();
        
        if (dashboardData.success) {
            // 헤더 정보 채우기
            studentNameDisplay.textContent = dashboardData.studentName;
            todayDateDisplay.textContent = dashboardData.todayDate;
            creditScoreDisplay.textContent = dashboardData.creditScore;
            currentBalanceDisplay.textContent = dashboardData.currentBalanceFormatted.split(' ')[0];
        }

        // 소비내역 정보를 요청합니다. (선택된 월 정보 포함)
        const transactionRes = await fetch('/api/transaction-info', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentName, month: selectedMonth })
        });
        const transactionData = await transactionRes.json();
        
        if (transactionData.success) {
            // 요약 정보 업데이트
            updateSummary(transactionData);
            // 월별 필터 버튼 만들기
            renderMonthButtons(transactionData.availableMonths, selectedMonth);
            // 거래내역 테이블 만들기
            renderTransactionTable(transactionData.transactionList);
        } else {
            console.error('소비내역 데이터 로딩 실패:', transactionData.message);
            if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="no-transactions">데이터 로딩에 실패했습니다.</td></tr>';
        }

    } catch (error) {
        console.error('소비내역 페이지 데이터 로딩 중 에러:', error);
        if (studentNameDisplay) studentNameDisplay.textContent = "통신 오류";
        if (tbody) tbody.innerHTML = '<tr><td colspan="5" class="no-transactions">서버와 통신 중 오류가 발생했습니다.</td></tr>';
    }
}

/**
 * 서버에서 받은 데이터로 요약 섹션을 업데이트하는 함수
 * @param {object} data - 서버에서 받은 소비내역 데이터 객체
 */
function updateSummary(data) {
    document.getElementById('total-net-income').textContent = `${data.totalNetIncome.toLocaleString()} 햇살 (${data.paydayCount}회)`;
    document.getElementById('total-savings').textContent = `${data.totalSavings.toLocaleString()} 햇살`;
    document.getElementById('total-mart-spending').textContent = `${data.totalMartSpending.toLocaleString()} 햇살`;
    document.getElementById('total-fines').textContent = `${data.totalFines.toLocaleString()} 햇살`;
}

/**
 * 서버에서 받은 월 목록으로 필터 버튼들을 동적으로 생성하는 함수
 * @param {string[]} availableMonths - ['2025-09', '2025-08'] 형태의 월 목록 배열
 * @param {string | null} selectedMonth - 현재 선택된 월
 */
function renderMonthButtons(availableMonths, selectedMonth) {
    const container = document.getElementById('month-filter-buttons');
    if (!container) return;
    container.innerHTML = ''; // 기존 버튼 비우기

    // '전체' 버튼 추가
    const allButton = document.createElement('button');
    allButton.className = 'month-button';
    allButton.textContent = '전체';
    allButton.dataset.month = ''; // data-month를 빈 문자열로 설정 (null 대신)
    if (!selectedMonth) { // 선택된 월이 없으면(null) '전체' 버튼을 활성화
        allButton.classList.add('active');
    }
    container.appendChild(allButton);

    // 각 월별 버튼 추가
    availableMonths.forEach(month => {
        const monthButton = document.createElement('button');
        monthButton.className = 'month-button';
        monthButton.textContent = month;
        monthButton.dataset.month = month;
        if (selectedMonth === month) {
            monthButton.classList.add('active');
        }
        container.appendChild(monthButton);
    });
}

/**
 * 서버에서 받은 거래 내역으로 테이블 본문을 동적으로 생성하는 함수
 * @param {object[]} transactions - 거래 내역 객체 배열
 */
function renderTransactionTable(transactions) {
    const tbody = document.getElementById('transaction-list-body');
    if (!tbody) return;
    tbody.innerHTML = ''; // 기존 목록 비우기

    if (transactions && transactions.length > 0) {
        transactions.forEach(tx => {
            const row = document.createElement('tr');
            const amountClass = tx.amount >= 0 ? 'amount-positive' : 'amount-negative';

            // 테이블 행(row)의 내부 HTML을 구성
            row.innerHTML = `
                <td>${tx.date}</td>
                <td>${tx.type}</td>
                <td>${tx.description}</td>
                <td class="${amountClass}">${tx.amount.toLocaleString()}</td>
                <td>${tx.balanceAfterTx.toLocaleString()}</td>
            `;
            tbody.appendChild(row);
        });
    } else {
        tbody.innerHTML = '<tr><td colspan="5" class="no-transactions">선택 기간 거래 내역이 없습니다.</td></tr>';
    }
}

/**
 * 페이지의 모든 고정적인 이벤트 리스너를 설정하는 함수.
 * 이 함수는 페이지가 처음 로드될 때 한 번만 실행됩니다.
 */
function setupEventListeners() {
    const backToDashboardButton = document.getElementById('back-to-dashboard');
    const logoutButton = document.getElementById('logout-button');
    const monthFilterContainer = document.getElementById('month-filter-buttons');

    if (backToDashboardButton) {
        backToDashboardButton.addEventListener('click', () => { window.location.href = '/dashboard'; });
    }
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            alert('로그아웃 되었습니다.');
            window.location.href = '/login';
        });
    }

    // 월별 필터 버튼 클릭 이벤트 (이벤트 위임 방식)
    // 컨테이너에 한 번만 이벤트를 등록하여, 나중에 동적으로 생성되는 버튼들도 모두 처리
    if (monthFilterContainer) {
        monthFilterContainer.addEventListener('click', (event) => {
            if (event.target.tagName === 'BUTTON') {
                const selectedMonth = event.target.dataset.month || null;
                loadTransactionData(selectedMonth);
            }
        });
    }
}