const express = require("express");
const { getMyRegistrations, cancelRegistration } = require("../controllers/registrationController");
const { protect } = require("../middleware/auth");

const router = express.Router();

// All routes here require the user to be logged in
router.use(protect);

router.get("/me", getMyRegistrations);
router.delete("/:id", cancelRegistration);

module.exports = router;
