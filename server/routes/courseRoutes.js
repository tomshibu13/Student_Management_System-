const express = require("express");

const router = express.Router();

const courseController = require(
  "../controllers/courseController"
);

router.get(
  "/",
  courseController.getAll
);

router.get(
  "/:id",
  courseController.getOne
);

router.post(
  "/",
  courseController.create
);

router.put(
  "/:id",
  courseController.update
);

router.delete(
  "/:id",
  courseController.remove
);

router.get(
  "/active",
  courseController.getActiveCourses
);
module.exports = router;