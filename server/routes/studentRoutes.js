const express = require("express");
const router = express.Router();

const studentController = require("../controllers/studentController");

const upload = require("../middleware/upload");

// Profile and CRUD Routes
router.get("/profile/me", studentController.getCurrentStudent);
router.get("/template", studentController.exportTemplate);
router.get("/export", studentController.exportStudents);
router.get("/", studentController.getAll);

router.get("/:id", studentController.getOne);

router.post("/", studentController.create);

router.put("/:id", studentController.update);
router.delete("/:id", studentController.remove);
router.put("/:id/marks", studentController.addOrUpdateMarks);
router.put("/:id/attendance", studentController.addOrUpdateAttendance);
router.post("/:id/documents", upload.single("file"), studentController.uploadDocument);
router.delete("/:id/documents/:docId", studentController.deleteDocument);
router.post(
  "/import",
  upload.single("file"),
  studentController.importStudents
);

module.exports = router;