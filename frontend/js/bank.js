// 페이지가 완전히 로드되면 자동으로 실행
document.addEventListener('DOMContentLoaded', () => {
    // 은행 페이지에 필요한 모든 데이터를 불러오고 화면을 구성합니다.
    loadBankPageData();
});

// 은행 페이지의 모든 데이터를 로드하고 화면을 업데이트하는 메인 함수
async function loadBankPageData() {
    // --- (수정 1/3) sessionStorage에서 실제 로그인된 학생 이름을 가져옵니다. ---
    const studentName = sessionStorage.getItem('studentName');

    // 만약 로그인 정보가 없으면 로그인 페이지로 보냅니다.
    if (!studentName) {
        alert('로그인 정보가 없습니다. 다시 로그인해주세요.');
        window.location.href = '/login';
        return;
    }
    // --------------------------------------------------------------------

    // --- HTML에서 데이터를 채울 요소들을 미리 찾아둡니다. ---
    const studentNameDisplay = document.getElementById('student-name-display');
    // const todayDateDisplay = document.getElementById('today-date-display'); // 헤더는 공통 로직으로 처리 가능
    // const creditScoreDisplay = document.getElementById('credit-score-display');
    // const currentBalanceDisplay = document.getElementById('current-balance-display');
    const headerContainer = document.getElementById('header-container'); // 헤더 전체를 제어하기 위함
    
    const totalNetIncomeEl = document.getElementById('total-net-income');
    const totalSpendingEl = document.getElementById('total-spending');
    const totalPrincipalSavedEl = document.getElementById('total-principal-saved');
    const totalInterestEarnedEl = document.getElementById('total-interest-earned');
    const savingsListEl = document.getElementById('savings-list');
    
    const backToDashboardButton = document.getElementById('back-to-dashboard');
    const logoutButton = document.getElementById('logout-button');
    // --- (추가 3/3) '저축하러 가기' 버튼 요소를 찾아둡니다. ---
    const goToSavingsButton = document.getElementById('go-to-apply-savings');
    // --------------------------------------------------------

    try {
        // --- (수정 2/3) 서버에 bank-info API만 한번 호출하여 모든 정보를 가져옵니다. ---
        const response = await fetch('/api/bank-info', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentName })
        });
        const data = await response.json();
        // ----------------------------------------------------------------------

        // 2. 데이터 로딩에 성공하면 화면의 내용을 채웁니다.
        if (data.success) {
            // 헤더 정보 채우기 (bankData에 모든 정보가 포함되어 있음)
            // (참고: 헤더를 위한 공통 JS 모듈을 만들면 더 효율적이지만, 지금은 페이지별로 처리)
            document.title = `나무은행 - ${data.name}`;
            studentNameDisplay.textContent = data.name;

            // (임시) 헤더 정보를 직접 채우는 로직 추가
            // 이 부분은 나중에 모든 페이지에서 공통으로 사용하는 header.js 같은 파일로 분리하면 더 좋습니다.
            const headerInfoEl = document.getElementById('header-info');
            if (headerInfoEl) {
                headerInfoEl.querySelector('.score-value').textContent = data.creditRating;
                headerInfoEl.querySelector('.balance-value').textContent = `${data.balance.toLocaleString()} 햇살`;
                // 오늘 날짜는 클라이언트에서 생성해도 무방합니다.
                const now = new Date();
                headerInfoEl.querySelector('.header-value-box').textContent = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
            }


            // 은행 요약 정보 채우기
            totalNetIncomeEl.textContent = `${data.totalNetIncome.toLocaleString()} 햇살 (${data.paydayCount}회)`;
            const totalSpending = (data.transactions || []).reduce((sum, tx) => tx.amount < 0 && tx.type !== '은행' ? sum + Math.abs(tx.amount) : sum, 0);
            totalSpendingEl.textContent = `${totalSpending.toLocaleString()} 햇살`;
            totalPrincipalSavedEl.textContent = `${data.totalPrincipalSaved.toLocaleString()} 햇살`;
            totalInterestEarnedEl.textContent = `${data.totalInterestEarned.toLocaleString()} 햇살`;

            // 파이 차트 그리기
            renderSummaryChart({ totalSpending, ...data });

            // 저축 목록 만들기
            renderSavingsList(data.savingsList);

        } else {
            console.error('데이터 로딩 실패:', data.message);
            studentNameDisplay.textContent = "오류";
        }

    } catch (error) {
        console.error('은행 데이터 로딩 중 에러:', error);
        studentNameDisplay.textContent = "통신 오류";
    }

    // 버튼 이벤트 리스너 연결
    if (backToDashboardButton) {
        backToDashboardButton.addEventListener('click', () => {
            window.location.href = '/dashboard';
        });
    }
    if (logoutButton) {
        logoutButton.addEventListener('click', () => {
            sessionStorage.clear(); // 로그아웃 시 세션 정보 삭제
            alert('로그아웃 되었습니다.');
            window.location.href = '/login';
        });
    }

    // --- (추가 3/3) '저축하러 가기' 버튼에 이벤트 리스너를 연결합니다. ---
    if (goToSavingsButton) {
        goToSavingsButton.addEventListener('click', () => {
            window.location.href = '/savings';
        });
    }
    // -----------------------------------------------------------
}

// 파이 차트를 그리는 함수 (기존과 동일)
function renderSummaryChart(data) {
    const ctx = document.getElementById('summaryChart');
    if (!ctx) return;

    const chartData = {
        totalSpending: data.totalSpending || 0,
        totalPrincipalSaved: data.totalPrincipalSaved || 0,
        totalInterestEarned: data.totalInterestEarned || 0,
    };
    const totalSum = Object.values(chartData).reduce((a, b) => a + b, 0);

    if (totalSum === 0) {
        // Chart.js 캔버스를 포함하는 부모 요소를 찾아서 내용을 교체합니다.
        const chartContainer = ctx.parentElement;
        if (chartContainer) {
            chartContainer.innerHTML = '<p class="no-savings">저축 또는 지출 내역이 없습니다.</p>';
        }
        return;
    }

    // Chart.js 라이브러리가 로드되었는지 확인
    if (typeof Chart === 'undefined' || typeof ChartDataLabels === 'undefined') {
        console.error('Chart.js 또는 chartjs-plugin-datalabels 라이브러리가 로드되지 않았습니다.');
        return;
    }
    
    new Chart(ctx, {
        type: 'pie',
        plugins: [ChartDataLabels],
        data: {
            labels: ['지출', '저축원금', '이자'],
            datasets: [{
                data: [chartData.totalSpending, chartData.totalPrincipalSaved, chartData.totalInterestEarned],
                backgroundColor: ['rgba(255, 99, 132, 0.7)', 'rgba(75, 192, 192, 0.7)', 'rgba(255, 206, 86, 0.7)'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                title: { display: true, text: '나의 저축 및 소비 현황', font: { size: 16 } },
                datalabels: {
                    formatter: (value, context) => {
                        if (value === 0) return '';
                        const percentage = (value * 100 / totalSum).toFixed(1) + "%";
                        return percentage;
                    },
                    color: '#000',
                    font: { weight: 'bold' }
                }
            }
        }
    });
}

// 저축 목록을 동적으로 생성하는 함수 (기존과 동일)
function renderSavingsList(savings) {
    const listElement = document.getElementById('savings-list');
    if (!listElement) return;

    listElement.innerHTML = ''; // 기존 목록을 비웁니다.

    if (savings && savings.length > 0) {
        savings.forEach(saving => {
            const listItem = document.createElement('li');
            if(saving.sheetRowIndex) listItem.dataset.sheetRowIndex = saving.sheetRowIndex;

            let statusClass = '';
            if (saving.status === '승인대기') statusClass = 'status-pending';
            else if (saving.status === '예금중') statusClass = 'status-active';
            else if (saving.status === '만기됨(찾기대기)') statusClass = 'status-matured-pending-withdrawal';
            else if (saving.status === '만기됨(지급완료)') statusClass = 'status-matured-paid';

            listItem.innerHTML = `
                <span class="amount">☀️ <strong>${saving.productName}: ${saving.amount} 햇살</strong></span>
                <span><span class="label">가입일:</span> ${saving.purchaseDate}</span>
                <span><span class="label">만기예정:</span> ${saving.maturityDate}</span>
                <span><span class="label">이율:</span> <strong>${saving.rate}%</strong></span>
                <span><span class="label">상태:</span> <strong class="${statusClass}">${saving.status}</strong></span>
                ${saving.canWithdraw ? `
                    <div class="withdraw-button-container">
                        <button class="withdraw-button" data-row-index="${saving.sheetRowIndex || ''}">예금 찾기</button>
                    </div>` : ''
                }
            `;
            listElement.appendChild(listItem);
        });
    } else {
        // innerHTML 대신 좀 더 안전한 방법으로 텍스트를 추가합니다.
        const noSavingsEl = document.createElement('p');
        noSavingsEl.className = 'no-savings';
        noSavingsEl.textContent = '현재 저축 중인 내역이 없습니다.';
        listElement.appendChild(noSavingsEl);
    }
}