// 전역 변수로 차트 인스턴스를 관리합니다.
let weeklyMealChartInstance = null;

// 페이지가 완전히 로드되면 자동으로 실행됩니다.
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadHealthPageData();
});

/**
 * 서버에 '나의 건강' 페이지 데이터를 요청하고 화면 전체를 업데이트하는 메인 함수
 */
async function loadHealthPageData() {
    // TODO: 나중에는 sessionStorage에서 로그인된 학생 이름을 가져와야 합니다.
    const studentName = '손예지'; // 지금은 테스트를 위해 이름 고정

    try {
        // 헤더 정보와 건강 정보를 동시에 요청하여 로딩 속도를 높입니다.
        const [dashboardRes, healthRes] = await Promise.all([
            fetch('/api/dashboard-info', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ studentName })
            }),
            fetch('/api/health-info', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ studentName })
            })
        ]);

        const dashboardData = await dashboardRes.json();
        const healthData = await healthRes.json();

        // 두 요청 모두 성공했는지 확인합니다.
        if (dashboardData.success && healthData.success) {
            updateHeaderAndTitle(dashboardData);
            renderHealthData(healthData);
        } else {
            console.error('데이터 로딩 실패:', dashboardData.message, healthData.message);
            document.querySelector('.content-container').innerHTML = '<h2>데이터 로딩 실패</h2>';
        }

    } catch (error) {
        console.error('건강 페이지 데이터 로딩 중 에러:', error);
        document.querySelector('.content-container').innerHTML = '<h2>서버 통신 중 오류 발생</h2>';
    }
}

/**
 * 헤더와 페이지 제목을 업데이트하는 함수
 * @param {object} data - /api/dashboard-info 에서 받은 데이터
 */
function updateHeaderAndTitle(data) {
    document.getElementById('today-date-display').textContent = data.todayDate;
    document.getElementById('credit-score-display').textContent = data.creditScore;
    document.getElementById('current-balance-display').textContent = data.currentBalanceFormatted.split(' ')[0];
    document.getElementById('student-name-display').textContent = data.studentName;
}

/**
 * 건강 관련 데이터를 화면에 표시하는 함수
 * @param {object} data - /api/health-info 에서 받은 데이터
 */
function renderHealthData(data) {
    // 1. 오늘의 식단 업데이트
    const mealMenuEl = document.getElementById('today-meal-menu');
    if (mealMenuEl) mealMenuEl.innerHTML = data.todayMenu;

    // 2. 평균 급식 점수 업데이트
    const averageScoreEl = document.getElementById('averageMealScore');
    if (averageScoreEl) {
        averageScoreEl.textContent = data.averageScore ? `${data.averageScore.toFixed(1)}점` : '기록 없음';
    }

    // 3. 주간 급식 차트 그리기
    renderWeeklyMealChart(data.weeklyScores);
}

/**
 * 주간 급식 점수 데이터로 막대 그래프를 그리는 함수
 * @param {Array<number|null>} scores - [월, 화, 수, 목, 금] 점수 배열
 */
function renderWeeklyMealChart(scores) {
    const ctx = document.getElementById('weeklyMealChart');
    if (!ctx) return;

    // 이전에 그려진 차트가 있다면 파괴하여 중복 생성을 방지합니다.
    if (weeklyMealChartInstance) {
        weeklyMealChartInstance.destroy();
    }

    // 점수가 하나라도 있는지 확인 (모두 null이 아닌지)
    const hasData = scores.some(score => score !== null);
    if (!hasData) {
        ctx.parentElement.innerHTML = '<p class="no-savings">이번 주 급식 기록이 없습니다.</p>';
        return;
    }

    weeklyMealChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['월', '화', '수', '목', '금'],
            datasets: [{
                label: '요일별 점수',
                data: scores,
                backgroundColor: 'rgba(75, 192, 192, 0.6)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, max: 100 } },
            plugins: {
                legend: { display: false },
                title: { display: false },
                datalabels: { // 차트 위에 점수 표시
                    anchor: 'end',
                    align: 'end',
                    formatter: (value) => value !== null ? value : '',
                    color: '#333',
                    font: { weight: 'bold' }
                }
            }
        },
        plugins: [ChartDataLabels] // 데이터 레이블 플러그인 활성화
    });
}

/**
 * 페이지의 고정적인 버튼 이벤트 리스너를 설정하는 함수
 */
function setupEventListeners() {
    document.getElementById('back-to-dashboard')?.addEventListener('click', () => { window.location.href = '/dashboard'; });
    document.getElementById('logout-button')?.addEventListener('click', () => {
        alert('로그아웃 되었습니다.');
        window.location.href = '/login';
    });
}