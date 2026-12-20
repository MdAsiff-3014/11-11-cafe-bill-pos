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
    const { name, rate, category, img, image, inStock } = req.body;
    const finalImg = img || image || '';
    const newDish = new Dish({
      name,
      rate,
      category,
      img: finalImg,
      image: finalImg,
      inStock: inStock !== undefined ? inStock : true,
    });
    const savedDish = await newDish.save();
    res.status(201).json(savedDish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/dishes/:id -> இருக்கும் டிஷ்யை எடிட்/அப்டேட் பண்ண
router.put('/:id', async (req, res) => {
  try {
    const { name, rate, category, img, image, inStock } = req.body;
    const finalImg = img !== undefined ? img : image;

    const updateFields = {};
    if (name !== undefined) updateFields.name = name;
    if (rate !== undefined) updateFields.rate = rate;
    if (category !== undefined) updateFields.category = category;
    if (inStock !== undefined) updateFields.inStock = inStock;
    if (finalImg !== undefined) {
      updateFields.img = finalImg;
      updateFields.image = finalImg;
    }

    const updatedDish = await Dish.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    );

    if (!updatedDish) {
      return res.status(404).json({ error: 'Dish not found' });
    }

    res.json(updatedDish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PATCH /api/dishes/:id/stock -> Out of Stock / In Stock சுவிட்ச் மாற்ற
router.patch('/:id/stock', async (req, res) => {
  try {
    const dish = await Dish.findById(req.params.id);
    if (!dish) {
      return res.status(404).json({ error: 'Dish not found' });
    }

    dish.inStock = req.body.inStock !== undefined ? req.body.inStock : !dish.inStock;
    const updatedDish = await dish.save();
    res.json(updatedDish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE /api/dishes/:id -> ஒரு டிஷ்யை நீக்க
router.delete('/:id', async (req, res) => {
  try {
    const deletedDish = await Dish.findByIdAndDelete(req.params.id);
    if (!deletedDish) {
      return res.status(404).json({ error: 'Dish not found' });
    }
    res.json({ message: 'Dish deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;