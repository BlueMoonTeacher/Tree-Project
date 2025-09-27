document.addEventListener('DOMContentLoaded', () => {
    // --- DOM 요소 가져오기 ---
    const loggerTitle = document.getElementById('logger-title');
    const studentListContainer = document.getElementById('student-list-container');
    const dateInput = document.getElementById('submission-standard-date');
    const typeSelect = document.getElementById('submission-type');
    const resultSelect = document.getElementById('submission-result');
    const remarksTextarea = document.getElementById('remarks');
    const saveButton = document.getElementById('save-submission-log');
    const statusMessage = document.getElementById('submission-log-status');
    
    const backToDashboardBtn = document.getElementById('back-to-dashboard');
    const logoutBtn = document.getElementById('logout-button');
    const refreshBtn = document.getElementById('refresh-button');
    
    // --- 상태 변수 ---
    let selectedStudent = null; // { id: '...', name: '...' } 형태로 저장
    let currentUser = null;

    /**
     * 페이지 초기화 함수
     */
    async function initializePage() {
        // 1. 로그인 및 역할 확인
        const studentName = sessionStorage.getItem('studentName');
        const studentRole = sessionStorage.getItem('studentRole');

        if (!studentName) {
            alert('로그인이 필요합니다.');
            window.location.href = '/login';
            return;
        }
        
        // '국세청장' 역할만 접근 가능 (임시 데이터 기준)
        if (studentRole !== '국세청장') {
            alert('이 페이지에 접근할 권한이 없습니다.');
            window.location.href = '/dashboard';
            return;
        }
        
        currentUser = { name: studentName, role: studentRole };
        
        // 2. 오늘 날짜 기본값 설정
        dateInput.value = new Date().toISOString().split('T')[0];

        // 3. 서버에서 페이지에 필요한 데이터 불러오기
        await loadInitialData();
    }

    /**
     * 서버로부터 초기 데이터(학생 목록, 제출물 종류 등)를 가져와 화면에 렌더링
     */
    async function loadInitialData() {
        try {
            statusMessage.textContent = "데이터를 불러오는 중입니다...";
            const response = await fetch('/api/submission-logger-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ studentName: currentUser.name })
            });

            const data = await response.json();

            if (data.success) {
                // 제목 설정
                loggerTitle.textContent = `📊 제출물 기록하기 (${data.loggerName})`;

                // 학생 목록 버튼 렌더링
                renderStudentList(data.students);

                // 드롭다운 메뉴 렌더링
                renderDropdown(typeSelect, data.submissionTypes, '-- 제출물 선택 --');
                renderDropdown(resultSelect, data.submissionResults, '-- 결과 선택 --');
                statusMessage.textContent = "기록할 학생을 선택하세요.";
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
     * 학생 목록 버튼을 동적으로 생성
     */
    function renderStudentList(students) {
        studentListContainer.innerHTML = ''; // 기존 내용 초기화
        if (!students || students.length === 0) {
            studentListContainer.innerHTML = '<p>기록할 학생이 없습니다.</p>';
            return;
        }

        students.forEach(student => {
            const button = document.createElement('button');
            button.className = 'student-button';
            button.textContent = student.name;
            button.dataset.studentId = student.id;
            button.dataset.studentName = student.name;
            
            button.addEventListener('click', () => {
                // 기존 선택 해제
                const currentSelected = document.querySelector('.student-button.selected');
                if (currentSelected) {
                    currentSelected.classList.remove('selected');
                }
                // 새로 선택
                button.classList.add('selected');
                selectedStudent = { id: student.id, name: student.name };
                
                statusMessage.textContent = `${student.name} 학생의 제출 정보를 입력하세요.`;
                statusMessage.style.color = 'green';
            });
            studentListContainer.appendChild(button);
        });
    }
    
    /**
     * Select 드롭다운의 Option들을 동적으로 생성
     */
    function renderDropdown(selectElement, options, placeholder) {
        selectElement.innerHTML = `<option value="">${placeholder}</option>`;
        options.forEach(option => {
            const optionElement = document.createElement('option');
            optionElement.value = option;
            optionElement.textContent = option;
            selectElement.appendChild(optionElement);
        });
    }

    /**
     * '기록 저장' 버튼 클릭 이벤트 핸들러
     */
    async function handleSaveSubmission() {
        // 1. 입력값 유효성 검사
        if (!selectedStudent) {
            alert('기록할 학생을 먼저 선택해주세요.');
            return;
        }
        if (!dateInput.value || !typeSelect.value || !resultSelect.value) {
            alert('제출 기준일, 제출물 종류, 결과를 모두 선택해야 합니다.');
            return;
        }

        // 2. 서버에 전송할 데이터 구성
        const submissionData = {
            studentId: selectedStudent.id,
            studentName: selectedStudent.name,
            submissionType: typeSelect.value,
            submissionResult: resultSelect.value,
            submissionStandardDate: dateInput.value,
            remarks: remarksTextarea.value,
            loggerName: currentUser.name
        };

        try {
            statusMessage.textContent = `${selectedStudent.name} 학생의 기록을 저장하는 중...`;
            saveButton.disabled = true;

            // 3. 서버 API 호출
            const response = await fetch('/api/record-submission', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(submissionData)
            });

            const result = await response.json();
            
            // 4. 결과 처리
            if (result.success) {
                statusMessage.textContent = result.message;
                statusMessage.style.color = 'blue';
                resetForm();
            } else {
                // 중복 기록인 경우 등 특정 서버 메시지 표시
                statusMessage.textContent = `실패: ${result.message}`;
                statusMessage.style.color = 'red';
            }

        } catch (error) {
            console.error('기록 저장 오류:', error);
            statusMessage.textContent = '기록 저장 중 네트워크 오류가 발생했습니다.';
            statusMessage.style.color = 'red';
        } finally {
            saveButton.disabled = false;
        }
    }

    /**
     * 입력 폼 초기화 함수
     */
    function resetForm() {
        const currentSelected = document.querySelector('.student-button.selected');
        if (currentSelected) {
            currentSelected.classList.remove('selected');
        }
        selectedStudent = null;
        typeSelect.value = '';
        resultSelect.value = '';
        remarksTextarea.value = '';
    }

    // --- 이벤트 리스너 연결 ---
    saveButton.addEventListener('click', handleSaveSubmission);
    backToDashboardBtn.addEventListener('click', () => window.location.href = '/dashboard');
    logoutBtn.addEventListener('click', () => {
        sessionStorage.clear();
        window.location.href = '/login';
    });
    refreshBtn.addEventListener('click', () => window.location.reload());

    // --- 페이지 실행 ---
    initializePage();
});