document.addEventListener('DOMContentLoaded', () => {
    // 모든 기능은 main 함수 안에서 시작됩니다.
    main(); 
});

async function main() {
    // Lucide 아이콘 렌더링 (HTML 로딩 후 즉시 실행)
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    
    // 페이지의 모든 DOM 요소를 한번에 찾아 객체로 관리합니다.
    const elements = {
        teacherName: document.getElementById('teacher-name-display'),
        schoolName: document.getElementById('school-name-display'),
        classroomList: document.getElementById('classroom-list'),
        mainNav: document.getElementById('main-nav'),
        initialView: document.getElementById('initial-view'),
        dataView: document.getElementById('data-view'),
        classroomTitle: document.getElementById('classroom-title'),
        studentTableBody: document.getElementById('student-table-body'),
        createClassModal: document.getElementById('create-class-modal'),
        classNameInput: document.getElementById('class-name-input'),
        classYearInput: document.getElementById('class-year-input'),
        createClassSidebarBtn: document.getElementById('create-class-sidebar-btn'),
        createClassMainBtn: document.getElementById('create-class-main-btn'),
        cancelCreateClassBtn: document.getElementById('cancel-create-class-btn'),
        confirmCreateClassBtn: document.getElementById('confirm-create-class-btn'),
        logoutBtn: document.getElementById('logout-btn')
    };
    
    // 서버에서 데이터를 가져와 화면을 초기화합니다.
    try {
        const response = await fetch('/api/teacher/dashboard-data');
        if (!response.ok) throw new Error('서버에서 데이터를 가져오는 데 실패했습니다.');
        
        const data = await response.json();
        if (!data.success) throw new Error(data.message);

        // 실제 데이터로 사용자 정보와 학급 목록을 채웁니다.
        populateUserInfo(data.teacher, elements);
        const activeClassroom = populateClassroomList(data.classrooms, elements);
        
        // 학급 유무에 따라 보여줄 화면을 결정합니다.
        updateMainView(activeClassroom, elements);
        
        // 만약 활성화된 학급이 있다면, 해당 학급의 학생 목록을 불러옵니다.
        if (activeClassroom) {
            // TODO: 학생 목록을 불러오는 API 호출 및 테이블 렌더링
            console.log(`활성화된 학급 "${activeClassroom.className}"의 학생 목록을 불러옵니다.`);
        }

    } catch (error) {
        console.error('초기화 오류:', error);
        alert(error.message || '페이지 로딩 중 오류가 발생했습니다.');
        // window.location.href = '/teacher-login';
    }

    // 모든 이벤트 리스너를 설정합니다.
    setupEventListeners(elements);
}

// --- 화면 구성 함수들 ---

function populateUserInfo(teacher, elements) {
    if (elements.teacherName) elements.teacherName.textContent = teacher.name ? `${teacher.name} 선생님` : '선생님';
    if (elements.schoolName) elements.schoolName.textContent = 'Tree-Class';
}

function populateClassroomList(classrooms, elements) {
    if (!elements.classroomList) return null;
    elements.classroomList.innerHTML = '';
    let activeClassroom = null;
    
    if (classrooms && classrooms.length > 0) {
        activeClassroom = classrooms[0]; // 첫 번째 학급을 기본 활성 학급으로 설정
        classrooms.forEach((cls, index) => {
            const link = document.createElement('a');
            link.href = `#`;
            link.className = `classroom-link block text-sm font-medium p-2 rounded-md ${index === 0 ? 'active-class' : 'text-slate-700 hover:bg-slate-200'}`;
            link.textContent = cls.className;
            link.dataset.classroomId = cls.id;
            elements.classroomList.appendChild(link);
        });
    }
    return activeClassroom;
}

function updateMainView(activeClassroom, elements) {
    if (activeClassroom) {
        elements.initialView.classList.add('hidden');
        elements.dataView.classList.remove('hidden');
        elements.mainNav.classList.remove('opacity-40', 'pointer-events-none');
        elements.classroomTitle.textContent = `${activeClassroom.className} 명렬표`;
    } else {
        elements.initialView.classList.remove('hidden');
        elements.dataView.classList.add('hidden');
        elements.mainNav.classList.add('opacity-40', 'pointer-events-none');
    }
}

// --- 이벤트 처리 함수들 ---

function setupEventListeners(elements) {
    // 모달 열기/닫기
    if (elements.createClassSidebarBtn) elements.createClassSidebarBtn.addEventListener('click', (e) => { e.preventDefault(); openCreateClassModal(elements); });
    if (elements.createClassMainBtn) elements.createClassMainBtn.addEventListener('click', () => openCreateClassModal(elements));
    if (elements.cancelCreateClassBtn) elements.cancelCreateClassBtn.addEventListener('click', () => closeCreateClassModal(elements));
    if (elements.confirmCreateClassBtn) elements.confirmCreateClassBtn.addEventListener('click', () => handleConfirmCreateClass(elements));
    
    // 로그아웃
    if (elements.logoutBtn) {
        elements.logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (confirm('로그아웃 하시겠습니까?')) {
                window.location.href = '/api/auth/logout';
            }
        });
    }

    // (추가!) 동적으로 생성된 학급 목록에 이벤트 위임 방식으로 클릭 이벤트 처리
    if (elements.classroomList) {
        elements.classroomList.addEventListener('click', (e) => {
            e.preventDefault();
            const targetLink = e.target.closest('.classroom-link');
            if (targetLink) {
                // 모든 링크에서 활성 클래스 제거
                elements.classroomList.querySelectorAll('.classroom-link').forEach(link => {
                    link.classList.remove('active-class');
                    link.classList.add('text-slate-700', 'hover:bg-slate-200');
                });
                // 클릭된 링크에만 활성 클래스 추가
                targetLink.classList.add('active-class');
                targetLink.classList.remove('text-slate-700', 'hover:bg-slate-200');
                
                elements.classroomTitle.textContent = `${targetLink.textContent} 명렬표`;
                // TODO: 선택된 학급의 학생 목록 불러오기 API 호출
                console.log(`선택된 학급 ID: ${targetLink.dataset.classroomId}`);
            }
        });
    }
}

function openCreateClassModal(elements) {
    elements.classYearInput.value = new Date().getFullYear();
    elements.classNameInput.value = '';
    elements.createClassModal.classList.remove('hidden');
    setTimeout(() => elements.createClassModal.classList.remove('modal-enter'), 10);
}

function closeCreateClassModal(elements) {
    elements.createClassModal.classList.add('modal-leave-active');
    setTimeout(() => {
        elements.createClassModal.classList.add('hidden');
        elements.createClassModal.classList.remove('modal-enter', 'modal-leave-active');
    }, 200);
}

async function handleConfirmCreateClass(elements) {
    const className = elements.classNameInput.value.trim();
    const schoolYear = elements.classYearInput.value;

    if (!className || !schoolYear) {
        alert('학급 이름과 학년도를 모두 입력해주세요.');
        return;
    }

    try {
        const response = await fetch('/api/teacher/classrooms', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ className, schoolYear })
        });
        const result = await response.json();

        if (result.success) {
            closeCreateClassModal(elements);
            // SweetAlert2로 더 예쁜 알림창 보여주기
            Swal.fire({
                icon: 'success',
                title: '성공!',
                text: '학급이 성공적으로 생성되었습니다!',
                timer: 1500,
                showConfirmButton: false
            }).then(() => {
                window.location.reload();
            });
        } else {
            throw new Error(result.message);
        }
    } catch (error) {
        console.error('학급 생성 실패:', error);
        Swal.fire({
            icon: 'error',
            title: '오류 발생',
            text: error.message || '학급 생성 중 문제가 발생했습니다.',
        });
    }
}