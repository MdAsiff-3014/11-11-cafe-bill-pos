const express = require('express');
const router = express.Router();
const Dish = require('../models/Dish');

// GET /api/dishes -> எல்லா டிஷ்களையும் எடுக்க
router.get('/', async (req, res) => {
  try {
    const dishes = await Dish.find().sort({ createdAt: 1 });
    res.json(dishes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/dishes -> புது டிஷ் ஆட் பண்ண
router.post('/', async (req, res) => {
  try {
    const { name, rate, category, img } = req.body;
    const newDish = new Dish({ name, rate, category, img });
    const savedDish = await newDish.save();
    res.status(201).json(savedDish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/dishes/:id -> ஒரு டிஷ்யை நீக்க
router.delete('/:id', async (req, res) => {
  try {
    await Dish.findByIdAndDelete(req.params.id);
    res.json({ message: 'Dish deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;