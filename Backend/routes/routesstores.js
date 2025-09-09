// routes/stores.js
const express = require('express');
const { Op } = require('sequelize');
const { Store, Rating, User } = require('../models/associations');
const { authenticate, authorize } = require('../middleware/auth');
const { validate, ratingSchema } = require('../middleware/validation');

const router = express.Router();

// Get all stores (public for normal users)
router.get('/', authenticate, async (req, res) => {
  try {
    const { 
      search, 
      sortBy = 'name', 
      sortOrder = 'asc',
      page = 1,
      limit = 10
    } = req.query;

    const where = {};
    const order = [[sortBy, sortOrder.toUpperCase()]];
    const offset = (page - 1) * limit;

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { address: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { count, rows: stores } = await Store.findAndCountAll({
      where,
      order,
      limit: parseInt(limit),
      offset,
      include: [{
        model: Rating,
        as: 'ratings',
        where: { userId: req.user.id },
        required: false,
        attributes: ['rating']
      }]
    });

    // Format stores with user's rating
    const formattedStores = stores.map(store => ({
      id: store.id,
      name: store.name,
      address: store.address,
      averageRating: parseFloat(store.averageRating) || 0,
      userRating: store.ratings.length > 0 ? store.ratings[0].rating : null
    }));

    res.json({
      stores: formattedStores,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      totalStores: count
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; });
  }
});

// Submit or update rating
router.post('/rate', authenticate, authorize(['user']), validate(ratingSchema), async (req, res) => {
  try {
    const { storeId, rating } = req.body;
    const userId = req.user.id;

    // Check if store exists
    const store = await Store.findByPk(storeId);
    if (!store) {
      return res.status(404).json({ message: 'Store not found' });
    }

    // Check if user already rated this store
    const existingRating = await Rating.findOne({
      where: { userId, storeId }
    });

    let ratingRecord;
    if (existingRating) {
      // Update existing rating
      existingRating.rating = rating;
      ratingRecord = await existingRating.save();
    } else {
      // Create new rating
      ratingRecord = await Rating.create({
        userId,
        storeId,
        rating
      });
    }

    // Update store's average rating
    const avgRating = await Rating.findOne({
      where: { storeId },
      attributes: [[Rating.sequelize.fn('AVG', Rating.sequelize.col('rating')), 'average']]
    });

    store.averageRating = parseFloat(avgRating.dataValues.average).toFixed(1);
    await store.save();

    res.json({
      message: existingRating ? 'Rating updated successfully' : 'Rating submitted successfully',
      rating: ratingRecord.rating,
      storeAverageRating: store.averageRating
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Store owner dashboard
router.get('/owner/dashboard', authenticate, authorize(['store_owner']), async (req, res) => {
  try {
    const store = await Store.findOne({
      where: { ownerId: req.user.id },
      include: [{
        model: Rating,
        as: 'ratings',
        include: [{
          model: User,
          as: 'user',
          attributes: ['name', 'email']
        }]
      }]
    });

    if (!store) {
      return res.status(404).json({ message: 'No store found for this owner' });
    }

    const ratingsWithUsers = store.ratings.map(rating => ({
      id: rating.id,
      rating: rating.rating,
      createdAt: rating.createdAt,
      user: rating.user
    }));

    res.json({
      store: {
        id: store.id,
        name: store.name,
        averageRating: parseFloat(store.averageRating) || 0,
        totalRatings: store.ratings.length
      },
      ratings: ratingsWithUsers
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message