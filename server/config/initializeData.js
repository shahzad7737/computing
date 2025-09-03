const User = require('../models/User');
const Program = require('../models/Program');
const Session = require('../models/Session');
const Semester = require('../models/Semester');
const Teacher = require('../models/Teacher');
const Student = require('../models/Student');
const Class = require('../models/Class');
const bcrypt = require("bcryptjs");

const initializeData = async () => {
  try {
    // Check if users already exist
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Data already initialized');
      return;
    }
   const adminPassword = await bcrypt.hash("cs.admin.123", 10);
   const teacherPassword = await bcrypt.hash("cs12345", 10);
   const coordinatorPassword = await bcrypt.hash("cs112233", 10);
   const studentPassword = await bcrypt.hash("12345", 10);
    // Create default users
    const users = [
      {
        email: 'myselfmshahzad@gmail.com',
        password: adminPassword,
        role: 'admin',
        name: 'Admin User'
      },
      {
        email: 'ali@gmail.com',
        password: studentPassword,
        role: 'student',
        name: 'Ali Ahmed'
      },
      {
        email: 'tehniyat@gmail.com',
        password: coordinatorPassword,
        role: 'coordinator',
        name: 'Tehniyat Coordinator'
      },
      {
        email: 'shahzad@gmail.com',
        password: teacherPassword,
        role: 'teacher',
        name: 'Shahzad Teacher'
      }
    ];

    // Create programs
    const programs = [
      {
        name: 'Computer Science',
        code: 'CS',
        duration: 4,
        description: 'Bachelor of Science in Computer Science'
      },
      {
        name: 'Information Technology',
        code: 'IT',
        duration: 4,
        description: 'Bachelor of Science in Information Technology'
      }
    ];

    // Create sessions
    const sessions = [
      {
        name: '2021-23',
        startYear: 2021,
        endYear: 2023
      },
      {
        name: '2022-24',
        startYear: 2022,
        endYear: 2024
      },
      {
        name: '2023-25',
        startYear: 2023,
        endYear: 2025
      }
    ];

    console.log('Creating initial data...');

    // Create programs first
    const createdPrograms = await Program.insertMany(programs);
    console.log('Programs created');

    // Create sessions
    const createdSessions = await Session.insertMany(sessions);
    console.log('Sessions created');

    // Create semesters for each program
    const semesters = [];
    createdPrograms.forEach(program => {
      for (let i = 1; i <= 8; i++) {
        semesters.push({
          name: `Semester ${i}`,
          number: i,
          program: program._id
        });
      }
    });

    const createdSemesters = await Semester.insertMany(semesters);
    console.log('Semesters created');

    // Create teacher
    const teacher = new Teacher({
      name: 'Shahzad Teacher',
      email: 'shahzad@gmail.com',
      cellNo: '+92-300-1234567',
      address: 'Lahore, Pakistan',
      qualification: 'MS Computer Science',
      specialization: 'Software Engineering'
    });
    const createdTeacher = await teacher.save();
    console.log('Teacher created');

    // Create student
    const student = new Student({
      rollNo: 'CS-2021-001',
      name: 'Ali Ahmed',
      class: null, // Will be set after class creation
      semester: createdSemesters.find(s => s.number === 1 && s.program.equals(createdPrograms[0]._id))._id,
      session: createdSessions[0]._id,
      cellNo: '+92-300-9876543',
      address: 'Karachi, Pakistan'
    });

    // Create class
    const classData = new Class({
      name: 'CS-1A',
      program: createdPrograms[0]._id,
      semester: createdSemesters.find(s => s.number === 1 && s.program.equals(createdPrograms[0]._id))._id,
      session: createdSessions[0]._id,
      teacher: createdTeacher._id,
      students: []
    });
    const createdClass = await classData.save();

    // Update student with class
    student.class = createdClass._id;
    const createdStudent = await student.save();

    // Update class with student
    createdClass.students.push(createdStudent._id);
    await createdClass.save();

    // Update teacher with assigned class
    createdTeacher.assignedClasses.push(createdClass._id);
    await createdTeacher.save();

    // Create users with references
    const usersToCreate = users.map(user => {
      if (user.role === 'student') {
        return { ...user, studentId: createdStudent._id };
      }
      if (user.role === 'teacher') {
        return { ...user, teacherId: createdTeacher._id };
      }
      return user;
    });

    await User.insertMany(usersToCreate);
    console.log('Users created');
    console.log('Initial data setup completed successfully!');
  } catch (error) {
    console.error('Error initializing data:', error);
  }
};

// Run initialization
initializeData();

module.exports = initializeData;