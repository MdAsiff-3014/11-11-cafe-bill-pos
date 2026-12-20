const express = require('express');
const router = express.Router();
const Dish = require('../models/Dish');

// Worker அல்லது Owner பாஸ்வேர்ட் சரிபார்ப்பு (Add/Edit/Delete Dish-க்காக)
const verifyMenuAccess = (req, res, next) => {
  const pass = req.headers['x-access-password'] || req.body?.accessPassword;
  const WORKER_MENU_PASS = process.env.WORKER_MENU_PASS || 'HH@menu26';
  const OWNER_HISTORY_PASS = process.env.OWNER_HISTORY_PASS || 'HH@owner99';

  if (pass && pass !== WORKER_MENU_PASS && pass !== OWNER_HISTORY_PASS) {
    return res
      .status(403)
      .json({ error: 'Unauthorized: Invalid Menu Access Password' });
  }
  next();
};

// GET /api/dishes -> எல்லா டிஷ்களையும் எடுக்க
router.get('/', async (req, res) => {
  try {
    const dishes = await Dish.find().sort({ createdAt: 1 });
    res.json(dishes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/dishes -> புது டிஷ் ஆட் பண்ண (Photo சப்போர்ட்டுடன்)
router.post('/', verifyMenuAccess, async (req, res) => {
  try {
    const { name, rate, category, img, image } = req.body;
    const finalImg = img || image || '';
    const newDish = new Dish({
      name,
      rate,
      category,
      img: finalImg,
      image: finalImg,
    });
    const savedDish = await newDish.save();
    res.status(201).json(savedDish);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/dishes/:id -> இருக்கும் டிஷ்யை எடிட்/அப்டேட் பண்ண
router.put('/:id', verifyMenuAccess, async (req, res) => {
  try {
    const { name, rate, category, img, image } = req.body;
    const finalImg = img !== undefined ? img : image;

    const updateFields = {
      name,
      rate,
      category,
    };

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

// DELETE /api/dishes/:id -> ஒரு டிஷ்யை நீக்க
router.delete('/:id', verifyMenuAccess, async (req, res) => {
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