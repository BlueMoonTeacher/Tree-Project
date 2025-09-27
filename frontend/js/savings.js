document.addEventListener('DOMContentLoaded', () => {
    // --- DOM 요소 가져오기 ---
    const savingsTitle = document.getElementById('savings-title');
    const productCards = document.querySelectorAll('.product-card');
    const depositAmountInput = document.getElementById('deposit-amount');
    const decreaseBtn = document.getElementById('decrease-amount');
    const increaseBtn = document.getElementById('increase-amount');
    const balanceWarning = document.getElementById('balance-warning');
    const expectedMaturityDisplay = document.getElementById('expected-maturity-display');
    const applyButton = document.getElementById('apply-savings-button');
    const statusMessage = document.getElementById('savings-apply-status');

    // --- 페이지 상태 변수 ---
    let currentUser = null;
    let savingsProductsData = null;
    let selectedProduct = null;
    let currentBalance = 0;
    let currentCreditRating = '';
    
    /**
     * 페이지 초기화 함수
     */
    async function initializePage() {
        const studentName = sessionStorage.getItem('studentName');
        if (!studentName) {
            alert('로그인이 필요합니다.');
            window.location.href = '/login';
            return;
        }
        currentUser = studentName;
        savingsTitle.textContent = `☀️ ${currentUser}님의 햇살 저축하기 ☀️`;

        await loadInitialData();
        setupEventListeners();
    }

    /**
     * 서버로부터 초기 데이터(상품 정보, 잔액 등)를 가져와 화면에 렌더링
     */
    async function loadInitialData() {
        try {
            const response = await fetch('/api/savings-page-info', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ studentName: currentUser })
            });
            const data = await response.json();

            if (data.success) {
                currentBalance = data.currentBalance;
                currentCreditRating = data.creditRating;
                savingsProductsData = data.savingsProducts;
                
                updateProductRates(data.creditRating);
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            console.error('초기 데이터 로딩 실패:', error);
            statusMessage.textContent = `오류: ${error.message}`;
            statusMessage.style.color = 'red';
        }
    }

    /**
     * 학생의 신용등급에 맞는 이율을 상품 카드에 업데이트하는 함수
     */
    function updateProductRates(creditRating) {
        productCards.forEach(card => {
            const productName = card.dataset.productName;
            const productInfo = savingsProductsData[productName];
            if (productInfo) {
                const rateInfo = productInfo.ratesByCredit.find(r => r.rating === creditRating);
                const rateDisplay = card.querySelector('.current-rate');
                if (rateInfo) {
                    rateDisplay.textContent = `나의 이율: ${rateInfo.rate}%`;
                } else {
                    rateDisplay.textContent = `이율 정보 없음`;
                    rateDisplay.style.color = 'grey';
                }
            }
        });
    }

    /**
     * 모든 이벤트 리스너를 설정하는 함수
     */
    function setupEventListeners() {
        productCards.forEach(card => {
            card.addEventListener('click', () => {
                document.querySelector('.product-card.selected')?.classList.remove('selected');
                card.classList.add('selected');
                selectedProduct = card.dataset.productName;
                updateExpectedMaturity();
            });
        });

        decreaseBtn.addEventListener('click', () => changeAmount(-100));
        increaseBtn.addEventListener('click', () => changeAmount(100));
        depositAmountInput.addEventListener('input', updateExpectedMaturity);
        applyButton.addEventListener('click', handleApplyForSaving);

        document.getElementById('back-to-bank').addEventListener('click', () => { window.location.href = '/bank'; });
        document.getElementById('logout-button').addEventListener('click', () => {
            sessionStorage.clear();
            window.location.href = '/login';
        });
    }
    
    function changeAmount(value) {
        let currentAmount = parseInt(depositAmountInput.value, 10) || 0;
        currentAmount += value;
        if (currentAmount < 100) currentAmount = 100;
        depositAmountInput.value = currentAmount;
        updateExpectedMaturity();
    }

    function updateExpectedMaturity() {
        const amount = parseInt(depositAmountInput.value, 10);

        if (!selectedProduct) {
            applyButton.disabled = true;
            applyButton.textContent = '상품을 선택해주세요';
            return;
        }
        if (isNaN(amount) || amount < 100 || amount % 100 !== 0) {
            applyButton.disabled = true;
            applyButton.textContent = '금액을 확인해주세요 (100단위)';
            expectedMaturityDisplay.textContent = '100 햇살 단위로 입력해주세요.';
            balanceWarning.style.display = 'none';
            return;
        }
        if (amount > currentBalance) {
            balanceWarning.style.display = 'block';
            applyButton.disabled = true;
            applyButton.textContent = '잔액이 부족합니다';
        } else {
            balanceWarning.style.display = 'none';
            applyButton.disabled = false;
            applyButton.textContent = '예금 신청하기';
        }

        const productInfo = savingsProductsData[selectedProduct];
        const rateInfo = productInfo.ratesByCredit.find(r => r.rating === currentCreditRating);
        
        if (rateInfo) {
            const interest = Math.floor(amount * (rateInfo.rate / 100));
            const total = amount + interest;
            expectedMaturityDisplay.innerHTML = 
                `만기 시 예상 금액: <strong>${total.toLocaleString()} 햇살</strong> 
                 (원금 ${amount.toLocaleString()} + 이자 ${interest.toLocaleString()})`;
        } else {
            expectedMaturityDisplay.textContent = '이율 정보를 계산할 수 없습니다.';
        }
    }

    async function handleApplyForSaving() {
        const amount = parseInt(depositAmountInput.value, 10);
        
        if (confirm(`${selectedProduct}에 ${amount.toLocaleString()} 햇살을 저축하시겠습니까?`)) {
            try {
                applyButton.disabled = true;
                statusMessage.textContent = '신청을 처리하는 중입니다...';
                statusMessage.style.color = 'blue';

                const response = await fetch('/api/apply-for-saving', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ studentName: currentUser, productName: selectedProduct, depositAmount: amount })
                });
                const result = await response.json();

                if (result.success) {
                    statusMessage.textContent = result.message;
                    statusMessage.style.color = 'green';
                    alert('예금 신청이 완료되었습니다! 2초 후 은행 페이지로 이동합니다.');
                    setTimeout(() => { window.location.href = '/bank' }, 2000);
                } else {
                    throw new Error(result.message);
                }

            } catch (error) {
                console.error('저축 신청 오류:', error);
                statusMessage.textContent = `오류: ${error.message}`;
                statusMessage.style.color = 'red';
                applyButton.disabled = false;
            }
        }
    }

    initializePage();
});