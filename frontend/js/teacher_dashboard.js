document.addEventListener('DOMContentLoaded', () => {
    // --- 상태 관리 (State) ---
    // 현재 로그인한 선생님 정보, 학급 목록, 현재 선택된 학급 ID 등을 저장하는 객체
    const state = {
        teacher: null,
        classrooms: [],
        currentClassroomId: null,
        students: [], // 현재 선택된 학급의 학생 목록
    };

    // --- DOM 요소 참조 (UI Elements) ---
    // 자주 사용하는 HTML 요소들을 미리 찾아 변수에 할당
    const ui = {
        teacherNameDisplay: document.getElementById('teacher-name-display'),
        classroomList: document.getElementById('classroom-list'),
        initialView: document.getElementById('initial-view'),
        dataView: document.getElementById('data-view'),
        classroomTitle: document.getElementById('classroom-title'),
        studentTableBody: document.getElementById('student-table-body'),
        paginationInfo: document.getElementById('pagination-info'),

        // '새 학급 만들기' 관련 요소
        createClassModal: document.getElementById('create-class-modal'),
        createClassSidebarBtn: document.getElementById('create-class-sidebar-btn'),
        createClassMainBtn: document.getElementById('create-class-main-btn'),
        cancelCreateClassBtn: document.getElementById('cancel-create-class-btn'),
        confirmCreateClassBtn: document.getElementById('confirm-create-class-btn'),
        classNameInput: document.getElementById('class-name-input'),
        classYearInput: document.getElementById('class-year-input'),

        // (추가!) '학생 추가' 관련 요소
        addStudentBtn: document.getElementById('add-student-btn'),
        addStudentModal: document.getElementById('add-student-modal'),
        addStudentForm: document.getElementById('add-student-form'),
        addStudentModalTitle: document.getElementById('add-student-modal-title'),
        cancelAddStudentBtn: document.getElementById('cancel-add-student-btn'),
        studentNameInput: document.getElementById('student-name-input'),
        studentNumberInput: document.getElementById('student-number-input'),
    };

    // --- API 호출 함수 ---
    // 백엔드와 통신하는 fetch 함수들을 모아놓은 객체
    const api = {
        getDashboardData: async () => {
            const response = await fetch('/api/teacher/dashboard-data');
            if (!response.ok) throw new Error('대시보드 데이터를 불러오는 데 실패했습니다.');
            return response.json();
        },
        createClassroom: async (className, schoolYear) => {
            const response = await fetch('/api/teacher/classrooms', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ className, schoolYear }),
            });
            return response.json();
        },
        // (추가!) 학급별 학생 목록 조회 API
        getStudentsByClassroom: async (classroomId) => {
            const response = await fetch(`/api/teacher/classrooms/${classroomId}/students`);
            if (!response.ok) throw new Error('학생 목록을 불러오는 데 실패했습니다.');
            return response.json();
        },
        // (추가!) 학생 추가 API
        createStudent: async (classroomId, studentName, studentNumber) => {
            const response = await fetch('/api/teacher/students', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ classroomId, studentName, studentNumber }),
            });
            return response.json();
        }
    };

    // --- 렌더링 함수 (UI Update) ---
    // 상태(state)가 변경되었을 때, 화면을 다시 그리는 함수들

    // 대시보드 전체를 다시 그리는 메인 함수
    const render = () => {
        if (!state.teacher) return; // 선생님 정보가 없으면 렌더링 중단

        ui.teacherNameDisplay.textContent = state.teacher.name;
        renderClassroomList();

        if (state.classrooms.length === 0) {
            ui.initialView.classList.remove('hidden');
            ui.initialView.classList.add('flex');
            ui.dataView.classList.add('hidden');
        } else {
            ui.initialView.classList.add('hidden');
            ui.initialView.classList.remove('flex');
            ui.dataView.classList.remove('hidden');

            // 학급이 있는데 아직 선택된 학급이 없다면 첫 번째 학급을 자동으로 선택
            if (!state.currentClassroomId && state.classrooms.length > 0) {
                selectClassroom(state.classrooms[0].id);
            } else {
                renderClassroomDetails();
                renderStudentList();
            }
        }
        lucide.createIcons(); // 아이콘 재 렌더링
    };

    // 사이드바의 학급 목록을 다시 그리는 함수
    const renderClassroomList = () => {
        ui.classroomList.innerHTML = '';
        if (state.classrooms.length === 0) {
            ui.classroomList.innerHTML = '<p class="text-xs text-center text-slate-500">생성된 학급이 없습니다.</p>';
            return;
        }
        state.classrooms.forEach(classroom => {
            const isActive = classroom.id === state.currentClassroomId;
            const classroomElement = document.createElement('a');
            classroomElement.href = '#';
            classroomElement.dataset.classroomId = classroom.id;
            classroomElement.className = `class-link flex items-center gap-2 p-2 text-sm font-medium rounded-md hover:bg-slate-200 ${isActive ? 'active-class' : 'text-slate-600'}`;
            classroomElement.innerHTML = `
                <i data-lucide="home" class="w-4 h-4"></i>
                <span>${classroom.className}</span>
            `;
            classroomElement.addEventListener('click', (e) => {
                e.preventDefault();
                selectClassroom(classroom.id);
            });
            ui.classroomList.appendChild(classroomElement);
        });
    };

    // (추가!) 학생 명렬표 테이블을 다시 그리는 함수
    const renderStudentList = () => {
        ui.studentTableBody.innerHTML = '';
        if (state.students.length === 0) {
            ui.studentTableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center p-8 text-slate-500">
                        아직 등록된 학생이 없습니다. '학생 추가' 버튼을 눌러 첫 학생을 등록해보세요.
                    </td>
                </tr>
            `;
            ui.paginationInfo.textContent = '학생이 없습니다.';
        } else {
            state.students.forEach(student => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td class="p-4"><input type="checkbox" class="rounded border-slate-300"></td>
                    <td class="p-4 font-medium">${student.studentNumber}</td>
                    <td class="p-4 font-semibold text-slate-900">${student.studentName}</td>
                    <td class="p-4 text-slate-500">-</td>
                    <td class="p-4 text-right text-slate-500">₩ 0</td>
                    <td class="p-4 text-right font-medium text-slate-800">₩ 0</td>
                    <td class="p-4 text-center text-slate-500">-</td>
                    <td class="p-4 text-slate-500">-</td>
                    <td class="p-4 text-right">
                        <button class="p-1 hover:bg-slate-100 rounded-md"><i data-lucide="more-horizontal" class="w-4 h-4"></i></button>
                    </td>
                `;
                ui.studentTableBody.appendChild(row);
            });
            ui.paginationInfo.textContent = `총 ${state.students.length}명의 학생`;
        }
        lucide.createIcons();
    };
    
    // (추가!) 메인 콘텐츠의 학급 제목 등 세부정보를 업데이트하는 함수
    const renderClassroomDetails = () => {
        const currentClass = state.classrooms.find(c => c.id === state.currentClassroomId);
        if (currentClass) {
            ui.classroomTitle.textContent = `${currentClass.className} 명렬표`;
            ui.addStudentModalTitle.textContent = `'${currentClass.className}'에 학생 추가`;
        }
    };


    // --- 이벤트 핸들러 및 로직 ---

    // 특정 학급을 선택했을 때 실행되는 함수
    const selectClassroom = async (classroomId) => {
        if (!classroomId) return;
        state.currentClassroomId = classroomId;

        try {
            const data = await api.getStudentsByClassroom(classroomId);
            if (data.success) {
                state.students = data.students;
            } else {
                state.students = [];
                Swal.fire('오류', data.message, 'error');
            }
        } catch (error) {
            state.students = [];
            Swal.fire('네트워크 오류', error.message, 'error');
        } finally {
            // 학생 목록 로딩 후, 전체 화면을 다시 그림
            render();
        }
    };

    // '새 학급 만들기' 모달 열기
    const openCreateClassModal = () => {
        ui.classNameInput.value = '';
        ui.classYearInput.value = new Date().getFullYear();
        ui.createClassModal.classList.remove('hidden');
    };
    
    // 모달 닫기
    const closeModal = (modal) => {
        modal.classList.add('hidden');
    };

    // '새 학급 만들기' 처리
    const handleCreateClassroom = async () => {
        const className = ui.classNameInput.value.trim();
        const schoolYear = ui.classYearInput.value;
        if (!className || !schoolYear) {
            Swal.fire('입력 오류', '학급 이름과 학년도를 모두 입력해주세요.', 'warning');
            return;
        }

        try {
            const result = await api.createClassroom(className, schoolYear);
            if (result.success) {
                state.classrooms.push(result.newClassroom); // 새 학급을 상태에 추가
                closeModal(ui.createClassModal);
                Swal.fire('성공!', result.message, 'success');
                selectClassroom(result.newClassroom.id); // 새로 만든 학급을 바로 선택
            } else {
                Swal.fire('오류', result.message, 'error');
            }
        } catch (error) {
            Swal.fire('네트워크 오류', error.message, 'error');
        }
    };
    
    // (추가!) '학생 추가' 처리
    const handleAddStudent = async (event) => {
        event.preventDefault(); // form의 기본 제출 동작 방지
        const studentName = ui.studentNameInput.value.trim();
        const studentNumber = ui.studentNumberInput.value;
        
        if (!state.currentClassroomId) {
            Swal.fire('오류', '학생을 추가할 학급이 선택되지 않았습니다.', 'error');
            return;
        }
        if (!studentName || !studentNumber) {
            Swal.fire('입력 오류', '학생 이름과 번호를 모두 입력해주세요.', 'warning');
            return;
        }

        try {
            const result = await api.createStudent(state.currentClassroomId, studentName, studentNumber);
            if (result.success) {
                state.students.push(result.newStudent); // 새 학생을 상태에 추가
                state.students.sort((a, b) => a.studentNumber - b.studentNumber); // 번호순 정렬
                closeModal(ui.addStudentModal);
                Swal.fire('성공!', result.message, 'success');
                render(); // 학생 목록을 포함하여 전체 화면 다시 그리기
            } else {
                Swal.fire('오류', result.message, 'error');
            }
        } catch (error) {
            Swal.fire('네트워크 오류', error.message, 'error');
        }
    };


    // --- 초기화 함수 ---
    const initialize = async () => {
        try {
            const data = await api.getDashboardData();
            if (data.success) {
                state.teacher = data.teacher;
                state.classrooms = data.classrooms;
                render(); // 초기 데이터 로딩 후 첫 렌더링
            } else {
                // 로그인 세션이 만료되었거나 없을 경우, 로그인 페이지로 리디렉션
                window.location.href = '/teacher-login';
            }
        } catch (error) {
            console.error('Initialization failed:', error);
            // 서버에 연결할 수 없을 때
            document.body.innerHTML = '<p>서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.</p>';
        }

        // --- 이벤트 리스너 바인딩 ---
        ui.createClassSidebarBtn.addEventListener('click', openCreateClassModal);
        ui.createClassMainBtn.addEventListener('click', openCreateClassModal);
        ui.cancelCreateClassBtn.addEventListener('click', () => closeModal(ui.createClassModal));
        ui.confirmCreateClassBtn.addEventListener('click', handleCreateClassroom);

        // (추가!) 학생 추가 관련 이벤트 리스너
        ui.addStudentBtn.addEventListener('click', () => {
            if (!state.currentClassroomId) {
                Swal.fire('알림', '먼저 학생을 추가할 학급을 선택해주세요.', 'info');
                return;
            }
            ui.addStudentForm.reset(); // 폼 초기화
            ui.addStudentModal.classList.remove('hidden');
        });
        ui.cancelAddStudentBtn.addEventListener('click', () => closeModal(ui.addStudentModal));
        ui.addStudentForm.addEventListener('submit', handleAddStudent);
    };

    // --- 애플리케이션 시작 ---
    initialize();
});