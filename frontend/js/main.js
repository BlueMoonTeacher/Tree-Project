document.addEventListener('DOMContentLoaded', () => {
    // 페이지가 로드되면 로그인 화면 기능을 즉시 설정합니다.
    if (document.querySelector('.student_login-container')) {
        setupstudent_loginScreen();
    }
});

function setupstudent_loginScreen() {
    // --- HTML 요소 가져오기 ---
    const student_loginContainer = document.querySelector('.student_login-container');
    const acctInput = document.getElementById('account-number');
    const nameInput = document.getElementById('student-name');
    const student_loginButton = document.getElementById('student_login-button');
    const studentCheckMsg = document.getElementById('student-check-message');
    const keypadSection = document.getElementById('keypad-section');
    const passwordInput = document.getElementById('password-input');
    const keypad = document.getElementById('keypad');
    const student_loginMsg = document.getElementById('student_login-message');

    // --- 이벤트 리스너 설정 ---

    // '다음' 버튼 클릭 시 학생 정보 확인
    student_loginButton.addEventListener('click', async () => {
        const accountNumber = acctInput.value.trim();
        const studentName = nameInput.value.trim();

        if (!accountNumber || !studentName) {
            studentCheckMsg.textContent = '통장 번호와 이름을 모두 입력해주세요.';
            return;
        }
        studentCheckMsg.textContent = '확인 중...';

        try {
            const response = await fetch('/api/check-student', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ accountNumber, studentName })
            });
            const result = await response.json();

            if (result.exists) {
                studentCheckMsg.textContent = '';
                keypadSection.classList.remove('hidden');
                student_loginContainer.classList.add('keypad-active');
            } else {
                studentCheckMsg.textContent = '일치하는 학생 정보가 없습니다.';
                keypadSection.classList.add('hidden');
                student_loginContainer.classList.remove('keypad-active');
            }
        } catch (error) {
            console.error('학생 확인 중 에러:', error);
            studentCheckMsg.textContent = '서버 통신 중 오류가 발생했습니다.';
        }
    });

    // 키패드 버튼 클릭 시 비밀번호 입력
    keypad.addEventListener('click', (event) => {
        const target = event.target;
        if (target.tagName !== 'BUTTON') return;
        student_loginMsg.textContent = '';
        const keyId = target.id;

        if (keyId.startsWith('key-')) {
            if (passwordInput.value.length < 4) {
                passwordInput.value += target.textContent;
            }
        } else if (keyId === 'clear-key') {
            passwordInput.value = '';
        } else if (keyId === 'submit-password-key') {
            handleFinalstudent_login();
        }
    });
}

// 최종 로그인 처리 함수
async function handleFinalstudent_login() {
    const passwordInput = document.getElementById('password-input');
    const student_loginMsg = document.getElementById('student_login-message');
    const accountNumber = document.getElementById('account-number').value.trim();
    const studentName = document.getElementById('student-name').value.trim();
    const password = passwordInput.value;

    if (password.length === 0) {
        student_loginMsg.textContent = '비밀번호를 입력해주세요.';
        return;
    }
    student_loginMsg.textContent = '로그인 중...';

    try {
        const response = await fetch('/api/student_login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accountNumber, studentName, password })
        });
        const result = await response.json();

        if (result.success) {
            // --- ✨ 여기가 문제를 해결하는 핵심 수정 부분입니다! ✨ ---
            // 로그인 성공 시, 서버가 보내준 학생 이름(result.name)과 역할(result.role)을
            // 브라우저의 임시 저장소(sessionStorage)에 저장합니다.
            // 이 정보가 대시보드 페이지로 가져갈 '입장권' 역할을 합니다.
            sessionStorage.setItem('studentName', result.name);
            sessionStorage.setItem('studentRole', result.role);
            // -----------------------------------------------------------

            // 저장이 완료된 후 대시보드 페이지로 이동합니다.
            window.location.href = '/dashboard'; 
        } else {
            student_loginMsg.textContent = result.message || '로그인에 실패했습니다.';
            passwordInput.value = '';
        }
    } catch (error) {
        console.error('로그인 중 에러:', error);
        student_loginMsg.textContent = '서버 통신 중 오류가 발생했습니다.';
    }
}