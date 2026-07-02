const express = require("express");
const router = express.Router();

const teacherController = require(
  "../controllers/teacherController"
);

router.get(
  "/",
  teacherController.getAll
);

router.post(
  "/",
  teacherController.create
);

router.put(
  "/:id",
  teacherController.update
);

router.delete(
  "/:id",
  teacherController.remove
);

module.exports = router;