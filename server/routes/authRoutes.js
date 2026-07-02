const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");
const auth = require("../middleware/auth");

// router.post("/register", authController.register);

router.post("/login", authController.login);

router.get(
  "/profile",
  auth,
  authController.getProfile
);

router.put(
  "/change-password",
  auth,
  authController.changePassword
);

router.get("/users", auth, authController.getUsers);
router.post("/users", auth, authController.createUser);
router.put("/users/:id", auth, authController.updateUser);
router.delete("/users/:id", auth, authController.deleteUser);

module.exports = router;