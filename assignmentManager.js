// =======================
// Assignment Class
// =======================
class Assignment {
  #grade; // keep grade private so no direct access mistakes happen

  constructor(name) {
    this.assignmentName = name; // store the name here
    this.status = "released"; // default status when created
    this.#grade = null; // no grade until submitted + graded
  }

  setGrade(g) {
    // store the grade privately
    this.#grade = g;

    // update status based on passing threshold
    if (g > 50) {
      this.status = "passed"; // passed the assignment
    } else {
      this.status = "failed"; // failed the assignment
    }
  }

  // small helper so other classes can read the grade
  getGradeValue() {
    return this.#grade;
  }
}

// =======================
// Observer Class
// =======================
class Observer {
  // simple notifier – prints stuff every time assignment updates
  notify(studentName, assignmentName, status) {
    console.log(
      `Observer → ${studentName}, ${assignmentName} has been ${status}.`
    );
  }
}

// =======================
// Student Class
// =======================
class Student {
  constructor(fullName, email, observer) {
    this.fullName = fullName; // student name for display
    this.email = email; // contact email – not used but required
    this.assignmentStatuses = []; // holds assignment objects
    this.observer = observer; // observer instance so we can notify
    // might eventually need timers for working states
  }

  setFullName(name) {
    this.fullName = name; // simple setter
  }

  setEmail(email) {
    this.email = email; // update email if needed
  }

  // helper to locate an assignment object
  getAssignment(assignmentName) {
    return this.assignmentStatuses.find(
      (a) => a.assignmentName === assignmentName
    );
  }

  // updates status OR grade depending on what's passed in
  updateAssignmentStatus(name, grade = null) {
    let a = this.getAssignment(name);

    // if assignment hasn't been created, make a new one
    if (!a) {
      a = new Assignment(name);
      this.assignmentStatuses.push(a);
      // notify that it was released
      this.observer.notify(this.fullName, name, "released");
      return;
    }

    // grade logic
    if (grade !== null) {
      a.setGrade(grade); // call private grade setter
      // notify based on new state
      this.observer.notify(
        this.fullName,
        name,
        a.status === "passed" ? "passed" : "failed"
      );
    }
  }

  // check assignment status, or return default if none exists
  getAssignmentStatus(name) {
    const a = this.getAssignment(name);
    if (!a) return "Hasn't been assigned"; // assignment doesn't exist yet

    return a.status; // return whatever the status currently is
  }

  async startWorking(name) {
    let a = this.getAssignment(name);

    // if no assignment exists, create it on the spot
    if (!a) {
      a = new Assignment(name);
      this.assignmentStatuses.push(a);
      // notify that assignment was released automatically
      this.observer.notify(this.fullName, name, "released");
    }

    // update the status to working
    a.status = "working";
    // notify user that student is working (kinda funny)
    this.observer.notify(this.fullName, name, "working on");

    // start timer that will eventually call submitAssignment
    // this simulates the student working for 500ms
    this.workTimer = setTimeout(() => this.submitAssignment(name), 500);
  }

  submitAssignment(name) {
    let a = this.getAssignment(name);
    if (!a) return; // shouldn't happen but added safety

    // if reminder forced early submission, kill the existing timer
    if (this.workTimer) clearTimeout(this.workTimer);

    // update status before it gets graded
    a.status = "submitted";
    this.observer.notify(this.fullName, name, "submitted");

    // small delay so “grading” feels real
    setTimeout(() => {
      // random grade from 0 to 100
      const randomGrade = Math.floor(Math.random() * 101);
      a.setGrade(randomGrade); // apply grade logic

      // notify about the outcome
      this.observer.notify(
        this.fullName,
        name,
        a.status === "passed" ? "passed" : "failed"
      );
    }, 500);
  }

  // compute average grade across all graded assignments
  getGrade() {
    const graded = this.assignmentStatuses
      .map((a) => a.getGradeValue())
      .filter((g) => g !== null); // only include graded ones

    if (graded.length === 0) return 0; // avoid division by zero

    // average grade calculation (equal weighting)
    return graded.reduce((a, b) => a + b, 0) / graded.length;
  }
}

// =======================
// ClassList
// =======================
class ClassList {
  constructor(observer) {
    this.students = []; // simple array holding students
    this.observer = observer; // so we can pass it along if needed
  }

  addStudent(student) {
    this.students.push(student); // append to list
    console.log(`${student.fullName} has been added to the classlist.`); // required printout
  }

  removeStudent(fullName) {
    // remove anyone matching the name – basic filter
    this.students = this.students.filter((s) => s.fullName !== fullName);
  }

  // look up student by their full name
  findStudentByName(name) {
    return this.students.find((s) => s.fullName === name);
  }

  // returns list of students who haven’t submitted
  findOutstandingAssignments(assignmentName) {
    return this.students
      .filter((s) => {
        const a = s.getAssignment(assignmentName);
        // return students:
        // 1) with no assignment created
        // 2) released/working/reminder states
        return !a || (a.status !== "submitted" && a.status !== "passed" && a.status !== "failed");
      })
      .map((s) => s.fullName); // return names only
  }

  // release multiple assignments at the same time
  async releaseAssignmentsParallel(assignmentNames) {
    const tasks = assignmentNames.map((assignmentName) => {
      return new Promise((resolve) => {
        this.students.forEach((student) =>
          student.updateAssignmentStatus(assignmentName)
        );
        resolve(); // instantly resolve since no delay needed
      });
    });

    // wait for all to finish (in parallel)
    return Promise.all(tasks);
  }

  sendReminder(assignmentName) {
    const outstanding = this.findOutstandingAssignments(assignmentName);

    // loop through every student who still hasn't submitted
    outstanding.forEach((studentName) => {
      const student = this.findStudentByName(studentName);
      const a = student.getAssignment(assignmentName);

      // just flip the status so observer prints reminder
      if (a) {
        a.status = "final reminder";
      }

      // notify observer that reminder went out
      this.observer.notify(studentName, assignmentName, "given a final reminder");

      // reminder forces immediate submission
      student.submitAssignment(assignmentName);
    });
  }
}

// =======================
// Example Usage
// =======================

// creating the shared observer
const observer = new Observer();
// creating the class list instance
const classList = new ClassList(observer);

// making two demo students like in instructions
const s1 = new Student("Alice Smith", "alice@example.com", observer);
const s2 = new Student("Bob Jones", "bob@example.com", observer);

// adding students — required console output
classList.addStudent(s1);
classList.addStudent(s2);

// releasing A1 and A2 at the same time
classList.releaseAssignmentsParallel(["A1", "A2"]).then(() => {
  // students start working on different assignments here
  s1.startWorking("A1");
  s2.startWorking("A2");

  // force reminder early to simulate interruption
  setTimeout(() => classList.sendReminder("A1"), 200);
});
