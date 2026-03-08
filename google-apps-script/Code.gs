// Google Apps Script Backend for Rajavadar Primary School Management System

// Initialize spreadsheet on first run
function initializeSpreadsheet() {
  let ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Create all required sheets if they don't exist
  const sheets = ['Students', 'Teachers', 'Admin', 'Attendance', 'Results', 'Notices', 'Assignments', 'Activities'];
  sheets.forEach(sheetName => {
    let sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    sheet.getRange('1:1').setFontWeight('bold').setBackground('#00631cff').setFontColor('#000000ff');
  });
  
  // Delete default Sheet1 if it exists
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet) ss.deleteSheet(defaultSheet);
  
  // Setup headers
  setupHeaders(ss);
  
  // Create default admin account if not exists
  const adminSheet = ss.getSheetByName('Admin');
  if (adminSheet.getLastRow() <= 1) {
    adminSheet.appendRow(['admin', 'admin123']);
  }
  
  return { success: true, spreadsheetId: ss.getId() };
}

function setupHeaders(ss) {
  const headers = {
    Students: ['id', 'studentId', 'name', 'fatherName', 'motherName', 'dob', 'class', 'address', 'phone', 'photoUrl', 'rollNumber', 'password', 'createdAt', 'gender'],
    Teachers: ['id', 'name', 'subject', 'assignedClass', 'username', 'password', 'createdAt'],
    Admin: ['username', 'password'],
    Attendance: ['id', 'studentId', 'studentName', 'class', 'date', 'status', 'teacherId', 'teacherName'],
    Results: ['id', 'studentId', 'class', 'subject', 'marks', 'maxMarks', 'term', 'teacherId'],
    Notices: ['id', 'title', 'content', 'postedBy', 'targetRole', 'date'],
    Assignments: ['id', 'title', 'description', 'class', 'subject', 'postedBy', 'date', 'fileUrl'],
    Activities: ['id', 'time', 'userRole', 'action', 'description']
  };
  
  Object.entries(headers).forEach(([sheetName, headerRow]) => {
    const sheet = ss.getSheetByName(sheetName);
    if (sheet) {
      sheet.getRange(1, 1, 1, headerRow.length).setValues([headerRow]);
    }
  });
}

// Ensure all required sheets exist
function ensureSheetsExist() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const requiredSheets = ['Students', 'Teachers', 'Admin', 'Attendance', 'Results', 'Notices', 'Assignments', 'Activities'];
    let sheetsCreated = false;
    
    requiredSheets.forEach(sheetName => {
      let sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        sheet.getRange('1:1').setFontWeight('bold').setBackground('#4CAF50').setFontColor('#ffffff');
        sheetsCreated = true;
      }
    });

    if (sheetsCreated) {
       setupHeaders(ss);
       
       // Ensure default admin account exists if recreating admin sheet
       const adminSheet = ss.getSheetByName('Admin');
       if (adminSheet && adminSheet.getLastRow() <= 1) {
           adminSheet.appendRow(['admin', 'admin123']);
       }
    }
  } catch (e) {
    console.error("Failed to ensure sheets: " + e.toString());
  }
}

// Login function
function doPost(e) {
  const params = JSON.parse(e.postData.contents);
  return handleRequest(params);
}

function doGet(e) {
  const params = e.parameter;
  return handleRequest(params);
}

function handleRequest(params) {
  ensureSheetsExist();
  
  const action = params.action;
  let response;
  
  try {
    switch(action) {
      case 'login':
        response = login(params.username, params.password, params.role);
        break;
      case 'addStudent':
        response = addStudent(params);
        break;
      case 'editStudent':
        response = editStudent(params);
        break;
      case 'deleteStudent':
        response = deleteStudent(params.id);
        break;
      case 'getStudents':
        response = getStudents(params.class);
        break;
      case 'getStudentById':
        response = getStudentById(params.id);
        break;
      case 'addTeacher':
        response = addTeacher(params);
        break;
      case 'editTeacher':
        response = editTeacher(params);
        break;
      case 'deleteTeacher':
        response = deleteTeacher(params.id);
        break;
      case 'getTeachers':
        response = getTeachers();
        break;
      case 'markAttendance':
        response = markAttendance(params);
        break;
      case 'getAttendanceByClass':
        response = getAttendanceByClass(params.class, params.date);
        break;
      case 'getAttendanceByStudent':
        response = getAttendanceByStudent(params.studentId);
        break;
      case 'getMonthlyReport':
        response = getMonthlyReport(params.class, params.month, params.year);
        break;
      case 'addResult':
        response = addResult(params);
        break;
      case 'addFullResult':
        response = addFullResult(params);
        break;
      case 'getResultsByStudent':
        response = getResultsByStudent(params.studentId);
        break;
      case 'getResultsByClass':
        response = getResultsByClass(params.class, params.term);
        break;
      case 'addNotice':
        response = addNotice(params);
        break;
      case 'getNotices':
        response = getNotices(params.targetRole);
        break;
      case 'deleteNotice':
        response = deleteNotice(params.id);
        break;
      case 'addAssignment':
        response = addAssignment(params);
        break;
      case 'getAssignments':
        response = getAssignments(params.class);
        break;
      case 'deleteAssignment':
        response = deleteAssignment(params.id);
        break;
      case 'getClassStats':
        response = getClassStats();
        break;
      case 'getAttendanceStats':
        response = getAttendanceStats(params.date);
        break;
      case 'getMonthlyAttendanceChart':
        response = getMonthlyAttendanceChart(params.month, params.year);
        break;
      case 'addActivity':
        response = addActivity(params);
        break;
      case 'getActivities':
        response = getActivities();
        break;
      default:
        response = { success: false, error: 'Invalid action' };
    }
  } catch(error) {
    response = { success: false, error: error.toString() };
  }
  
  return ContentService.createTextOutput(JSON.stringify(response))
    .setMimeType(ContentService.MimeType.JSON);
}

// Authentication
function login(username, password, role) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  if (role === 'admin') {
    const sheet = ss.getSheetByName('Admin');
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][0] === username && data[i][1] === password) {
        return { success: true, role: 'admin', user: { username } };
      }
    }
  } else if (role === 'teacher') {
    const sheet = ss.getSheetByName('Teachers');
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][4] === username && data[i][5] === password) {
        return { 
          success: true, 
          role: 'teacher', 
          user: { 
            id: data[i][0],
            name: data[i][1],
            subject: data[i][2],
            assignedClass: data[i][3]
          } 
        };
      }
    }
  } else if (role === 'student') {
    const sheet = ss.getSheetByName('Students');
    const data = sheet.getDataRange().getValues();
    
    for (let i = 1; i < data.length; i++) {
      if (data[i][1] === username && data[i][11] === password) {
        return { 
          success: true, 
          role: 'student', 
          user: { 
            id: data[i][0],
            studentId: data[i][1],
            name: data[i][2],
            class: data[i][6],
            rollNumber: data[i][10],
            photoUrl: data[i][9]
          } 
        };
      }
    }
  }
  
  return { success: false, error: 'Invalid credentials' };
}

// Student Management
function addStudent(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  
  const studentId = 'STU' + Date.now() + Math.floor(Math.random() * 1000);
  const id = Utilities.getUuid();
  const rollNumber = generateRollNumber(params.class);
  const createdAt = new Date().toISOString();
  
  const studentData = [
    id,
    studentId,
    params.name,
    params.fatherName,
    params.motherName,
    params.dob,
    params.class,
    params.address,
    params.phone,
    params.photoUrl || '',
    rollNumber,
    params.password || 'student123',
    createdAt,
    params.gender || ''
  ];
  
  sheet.appendRow(studentData);
  
  // Log activity
  addActivity({
    userRole: 'System',
    action: 'Add Student',
    description: `Added student: ${params.name} (${studentId})`
  });
  
  return { success: true, studentId, rollNumber };
}

function editStudent(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === params.id) {
      const row = i + 1;
      const updates = [
        params.name,
        params.fatherName,
        params.motherName,
        params.dob,
        params.class,
        params.address,
        params.phone,
        params.photoUrl,
        params.gender
      ];
      
      const cols = [3, 4, 5, 6, 7, 8, 9, 10, 14];
      
      updates.forEach((value, index) => {
        if (value !== undefined) {
          sheet.getRange(row, cols[index]).setValue(value);
        }
      });
      
      // Log activity
      addActivity({
        userRole: params.userRole || 'System',
        action: 'Edit Student',
        description: `Edited student: ${params.name}`
      });
      
      return { success: true };
    }
  }
  
  return { success: false, error: 'Student not found' };
}

function deleteStudent(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  const data = sheet.getDataRange().getValues();
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][0] === id) {
      const studentName = data[i][2];
      sheet.deleteRow(i + 1);
      
      // Log activity
      addActivity({
        userRole: 'System',
        action: 'Delete Student',
        description: `Deleted student: ${studentName}`
      });
      
      return { success: true };
    }
  }
  
  return { success: false, error: 'Student not found' };
}

function getStudents(className) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  const data = sheet.getDataRange().getValues();
  const students = [];
  
  for (let i = 1; i < data.length; i++) {
    if (!className || data[i][6] === className) {
      students.push({
        id: data[i][0],
        studentId: data[i][1],
        name: data[i][2],
        fatherName: data[i][3],
        motherName: data[i][4],
        dob: data[i][5],
        class: data[i][6],
        address: data[i][7],
        phone: data[i][8],
        photoUrl: data[i][9],
        rollNumber: data[i][10],
        createdAt: data[i][12],
        gender: data[i][13] || ''
      });
    }
  }
  
  return { success: true, students };
}

function getStudentById(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === id || data[i][1] === id) {
      return {
        success: true,
        student: {
          id: data[i][0],
          studentId: data[i][1],
          name: data[i][2],
          fatherName: data[i][3],
          motherName: data[i][4],
          dob: data[i][5],
          class: data[i][6],
          address: data[i][7],
          phone: data[i][8],
          photoUrl: data[i][9],
          rollNumber: data[i][10],
          createdAt: data[i][12],
          gender: data[i][13] || ''
        }
      };
    }
  }
  
  return { success: false, error: 'Student not found' };
}

// Teacher Management
function addTeacher(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Teachers');
  
  const id = Utilities.getUuid();
  const createdAt = new Date().toISOString();
  
  const teacherData = [
    id,
    params.name,
    params.subject,
    params.assignedClass || '',
    params.username,
    params.password || 'teacher123',
    createdAt
  ];
  
  sheet.appendRow(teacherData);
  
  // Log activity
  addActivity({
    userRole: 'System',
    action: 'Add Teacher',
    description: `Added teacher: ${params.name}`
  });
  
  return { success: true, id };
}

function editTeacher(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Teachers');
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === params.id) {
      const row = i + 1;
      const updates = [
        params.name,
        params.subject,
        params.assignedClass
      ];
      
      updates.forEach((value, index) => {
        if (value !== undefined) {
          sheet.getRange(row, index + 2).setValue(value);
        }
      });
      
      // Log activity
      addActivity({
        userRole: params.userRole || 'System',
        action: 'Edit Teacher',
        description: `Edited teacher: ${params.name}`
      });
      
      return { success: true };
    }
  }
  
  return { success: false, error: 'Teacher not found' };
}

function deleteTeacher(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Teachers');
  const data = sheet.getDataRange().getValues();
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][0] === id) {
      const teacherName = data[i][1];
      sheet.deleteRow(i + 1);
      
      // Log activity
      addActivity({
        userRole: 'System',
        action: 'Delete Teacher',
        description: `Deleted teacher: ${teacherName}`
      });
      
      return { success: true };
    }
  }
  
  return { success: false, error: 'Teacher not found' };
}

function getTeachers() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Teachers');
  const data = sheet.getDataRange().getValues();
  const teachers = [];
  
  for (let i = 1; i < data.length; i++) {
    teachers.push({
      id: data[i][0],
      name: data[i][1],
      subject: data[i][2],
      assignedClass: data[i][3],
      username: data[i][4],
      createdAt: data[i][6]
    });
  }
  
  return { success: true, teachers };
}

// Attendance Management - Updated with student name and teacher name
function markAttendance(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Attendance');
  
  // Check if attendance already marked for this student today
  const data = sheet.getDataRange().getValues();
  const today = new Date().toISOString().split('T')[0];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === params.studentId && data[i][4].split('T')[0] === today) {
      return { success: false, error: 'Attendance already marked for today' };
    }
  }
  
  const id = Utilities.getUuid();
  const date = new Date().toISOString();
  
  // Get student name
  const studentSheet = ss.getSheetByName('Students');
  const studentData = studentSheet.getDataRange().getValues();
  let studentName = '';
  for (let i = 1; i < studentData.length; i++) {
    if (studentData[i][1] === params.studentId) {
      studentName = studentData[i][2];
      break;
    }
  }
  
  // Get teacher name
  const teacherSheet = ss.getSheetByName('Teachers');
  const teacherData = teacherSheet.getDataRange().getValues();
  let teacherName = '';
  for (let i = 1; i < teacherData.length; i++) {
    if (teacherData[i][0] === params.teacherId) {
      teacherName = teacherData[i][1];
      break;
    }
  }
  
  const attendanceData = [
    id,
    params.studentId,
    studentName,
    params.class,
    date,
    params.status,
    params.teacherId,  // Keeping teacherId
    teacherName        // Adding teacherName
  ];
  
  sheet.appendRow(attendanceData);
  
  // Log activity
  addActivity({
    userRole: params.userRole || 'Teacher',
    action: 'Mark Attendance',
    description: `Marked ${params.status} for ${studentName}`
  });
  
  return { success: true, id };
}

function getAttendanceByClass(className, date) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Attendance');
  const data = sheet.getDataRange().getValues();
  const attendance = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][3] === className && (!date || data[i][4].split('T')[0] === date)) {
      attendance.push({
        id: data[i][0],
        studentId: data[i][1],
        studentName: data[i][2],
        class: data[i][3],
        date: data[i][4],
        status: data[i][5],
        teacherId: data[i][6],
        teacherName: data[i][7]
      });
    }
  }
  
  return { success: true, attendance };
}

function getAttendanceByStudent(studentId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Attendance');
  const data = sheet.getDataRange().getValues();
  const attendance = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === studentId) {
      attendance.push({
        id: data[i][0],
        studentId: data[i][1],
        studentName: data[i][2],
        class: data[i][3],
        date: data[i][4],
        status: data[i][5],
        teacherId: data[i][6],
        teacherName: data[i][7]
      });
    }
  }
  
  return { success: true, attendance };
}

function getMonthlyReport(className, month, year) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Attendance');
  const data = sheet.getDataRange().getValues();
  const report = {};
  
  const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
  const endDate = new Date(year, month, 0).toISOString().split('T')[0];
  
  for (let i = 1; i < data.length; i++) {
    const dateStr = data[i][4].split('T')[0];
    if (data[i][3] === className && dateStr >= startDate && dateStr <= endDate) {
      if (!report[data[i][1]]) {
        report[data[i][1]] = { 
          studentName: data[i][2],
          present: 0, 
          absent: 0, 
          total: 0 
        };
      }
      
      if (data[i][5] === 'Present') {
        report[data[i][1]].present++;
      } else {
        report[data[i][1]].absent++;
      }
      report[data[i][1]].total++;
    }
  }
  
  return { success: true, report };
}

// Results Management
function addResult(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Results');
  
  const id = Utilities.getUuid();
  
  const resultData = [
    id,
    params.studentId,
    params.class,
    params.subject,
    params.marks,
    params.maxMarks,
    params.term,
    params.teacherId
  ];
  
  sheet.appendRow(resultData);
  
  // Log activity
  addActivity({
    userRole: params.userRole || 'Teacher',
    action: 'Add Result',
    description: `Added result for student ID: ${params.studentId}, Subject: ${params.subject}`
  });
  
  return { success: true, id };
}

function addFullResult(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Results');
  
  if (!params.results || !Array.isArray(params.results) || params.results.length === 0) {
    return { success: false, error: 'Invalid results data' };
  }
  
  const rowsToAppend = [];
  const addedIds = [];
  
  params.results.forEach(res => {
    // Only add if marks are provided
    if (res.marks !== '' && res.marks !== null && res.marks !== undefined) {
      const id = Utilities.getUuid();
      rowsToAppend.push([
        id,
        params.studentId,
        params.class,
        res.subject,
        res.marks,
        res.maxMarks || 100,
        params.term,
        params.teacherId
      ]);
      addedIds.push(id);
    }
  });
  
  if (rowsToAppend.length > 0) {
    sheet.getRange(sheet.getLastRow() + 1, 1, rowsToAppend.length, rowsToAppend[0].length).setValues(rowsToAppend);
    
    // Log activity
    addActivity({
      userRole: params.userRole || 'Teacher',
      action: 'Add Full Result',
      description: `Added full result for student ID: ${params.studentId}, Term: ${params.term}`
    });
  }
  
  return { success: true, ids: addedIds };
}

function getResultsByStudent(studentId) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Results');
  const data = sheet.getDataRange().getValues();
  const results = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][1] === studentId) {
      results.push({
        id: data[i][0],
        subject: data[i][3],
        marks: data[i][4],
        maxMarks: data[i][5],
        term: data[i][6],
        percentage: (data[i][4] / data[i][5] * 100).toFixed(2)
      });
    }
  }
  
  return { success: true, results };
}

function getResultsByClass(className, term) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Results');
  const data = sheet.getDataRange().getValues();
  const results = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][2] === className && (!term || data[i][6] === term)) {
      results.push({
        id: data[i][0],
        studentId: data[i][1],
        subject: data[i][3],
        marks: data[i][4],
        maxMarks: data[i][5],
        term: data[i][6]
      });
    }
  }
  
  return { success: true, results };
}

// Notices Management
function addNotice(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Notices');
  
  const id = Utilities.getUuid();
  const date = new Date().toISOString();
  
  const noticeData = [
    id,
    params.title,
    params.content,
    params.postedBy,
    params.targetRole || 'All',
    date
  ];
  
  sheet.appendRow(noticeData);
  
  // Log activity
  addActivity({
    userRole: params.userRole || 'System',
    action: 'Add Notice',
    description: `Added notice: ${params.title}`
  });
  
  return { success: true, id };
}

function getNotices(targetRole) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Notices');
  const data = sheet.getDataRange().getValues();
  const notices = [];
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (!targetRole || data[i][4] === targetRole || data[i][4] === 'All') {
      notices.push({
        id: data[i][0],
        title: data[i][1],
        content: data[i][2],
        postedBy: data[i][3],
        targetRole: data[i][4],
        date: data[i][5]
      });
    }
  }
  
  return { success: true, notices };
}

function deleteNotice(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Notices');
  const data = sheet.getDataRange().getValues();
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][0] === id) {
      const noticeTitle = data[i][1];
      sheet.deleteRow(i + 1);
      
      // Log activity
      addActivity({
        userRole: 'System',
        action: 'Delete Notice',
        description: `Deleted notice: ${noticeTitle}`
      });
      
      return { success: true };
    }
  }
  
  return { success: false, error: 'Notice not found' };
}

// Assignments Management
function addAssignment(params) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Assignments');
  
  const id = Utilities.getUuid();
  const date = new Date().toISOString();
  
  const assignmentData = [
    id,
    params.title,
    params.description,
    params.class,
    params.subject,
    params.postedBy,
    date,
    params.fileUrl || ''
  ];
  
  sheet.appendRow(assignmentData);
  
  // Log activity
  addActivity({
    userRole: params.userRole || 'Teacher',
    action: 'Add Assignment',
    description: `Added assignment: ${params.title} for Class ${params.class}`
  });
  
  return { success: true, id };
}

function getAssignments(className) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Assignments');
  const data = sheet.getDataRange().getValues();
  const assignments = [];
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (!className || data[i][3] === className) {
      assignments.push({
        id: data[i][0],
        title: data[i][1],
        description: data[i][2],
        class: data[i][3],
        subject: data[i][4],
        postedBy: data[i][5],
        date: data[i][6],
        fileUrl: data[i][7]
      });
    }
  }
  
  return { success: true, assignments };
}

function deleteAssignment(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Assignments');
  const data = sheet.getDataRange().getValues();
  
  for (let i = data.length - 1; i >= 1; i--) {
    if (data[i][0] === id) {
      const assignmentTitle = data[i][1];
      sheet.deleteRow(i + 1);
      
      // Log activity
      addActivity({
        userRole: 'System',
        action: 'Delete Assignment',
        description: `Deleted assignment: ${assignmentTitle}`
      });
      
      return { success: true };
    }
  }
  
  return { success: false, error: 'Assignment not found' };
}

// Statistics
function getClassStats() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const studentsSheet = ss.getSheetByName('Students');
  const teachersSheet = ss.getSheetByName('Teachers');
  const attendanceSheet = ss.getSheetByName('Attendance');
  
  const students = studentsSheet.getDataRange().getValues();
  const teachers = teachersSheet.getDataRange().getValues();
  const attendance = attendanceSheet.getDataRange().getValues();
  
  // Class-wise student count
  const classStats = {};
  for (let i = 1; i < students.length; i++) {
    const className = students[i][6];
    classStats[className] = (classStats[className] || 0) + 1;
  }
  
  // Total counts
  const totalStudents = students.length - 1;
  const totalTeachers = teachers.length - 1;
  const totalClasses = Object.keys(classStats).length;
  const todayAttendance = attendance.filter((row, index) => 
    index > 0 && row[4].split('T')[0] === new Date().toISOString().split('T')[0]
  ).length;
  
  return {
    success: true,
    stats: {
      totalStudents,
      totalTeachers,
      totalClasses,
      todayAttendance,
      classDistribution: classStats
    }
  };
}

function getAttendanceStats(date) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const attendanceSheet = ss.getSheetByName('Attendance');
  const attendance = attendanceSheet.getDataRange().getValues();
  
  const targetDate = date || new Date().toISOString().split('T')[0];
  
  let present = 0;
  let absent = 0;
  
  for (let i = 1; i < attendance.length; i++) {
    if (attendance[i][4].split('T')[0] === targetDate) {
      if (attendance[i][5] === 'Present') {
        present++;
      } else {
        absent++;
      }
    }
  }
  
  return {
    success: true,
    stats: {
      date: targetDate,
      present,
      absent,
      total: present + absent
    }
  };
}

function getMonthlyAttendanceChart(month, year) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const attendanceSheet = ss.getSheetByName('Attendance');
  const attendance = attendanceSheet.getDataRange().getValues();
  
  const targetMonth = month || new Date().getMonth() + 1;
  const targetYear = year || new Date().getFullYear();
  
  const dailyStats = {};
  
  for (let i = 1; i < attendance.length; i++) {
    const date = new Date(attendance[i][4]);
    if (date.getMonth() + 1 === targetMonth && date.getFullYear() === targetYear) {
      const dateStr = date.toISOString().split('T')[0];
      if (!dailyStats[dateStr]) {
        dailyStats[dateStr] = { present: 0, absent: 0, total: 0 };
      }
      
      if (attendance[i][5] === 'Present') {
        dailyStats[dateStr].present++;
      } else {
        dailyStats[dateStr].absent++;
      }
      dailyStats[dateStr].total++;
    }
  }
  
  return {
    success: true,
    stats: dailyStats
  };
}

// Helper Functions
function generateRollNumber(className) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName('Students');
  const data = sheet.getDataRange().getValues();
  
  let maxRoll = 0;
  for (let i = 1; i < data.length; i++) {
    if (data[i][6] == className) {
      const roll = parseInt(data[i][10], 10) || 0;
      maxRoll = Math.max(maxRoll, roll);
    }
  }
  
  return maxRoll + 1;
}

// Activity Log Management
function addActivity(params) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Activities');
    if (!sheet) return { success: false, error: 'Activities sheet not found' };
    
    // Structure: ['id', 'time', 'userRole', 'action', 'description']
    const id = Utilities.getUuid();
    const time = new Date().toISOString();
    
    sheet.appendRow([
      id,
      time,
      params.userRole || 'System',
      params.action || 'Unknown',
      params.description || ''
    ]);
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function getActivities() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Activities');
    if (!sheet) return { success: true, activities: [] };
    
    const data = sheet.getDataRange().getValues();
    if (data.length <= 1) return { success: true, activities: [] };
    
    const activities = [];
    // Start from bottom up to get the 10 most recent
    const startIdx = Math.max(1, data.length - 10);
    
    for (let i = data.length - 1; i >= startIdx; i--) {
      activities.push({
        id: data[i][0],
        time: data[i][1],
        userRole: data[i][2],
        action: data[i][3],
        description: data[i][4]
      });
    }
    
    return { success: true, activities: activities };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

// Initialize on script load
function initialize() {
  return initializeSpreadsheet();
}

// Run this function first to set up the spreadsheet
function setup() {
  return initializeSpreadsheet();
}