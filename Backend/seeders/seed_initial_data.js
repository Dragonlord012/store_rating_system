// seeders/seed-initial-data.js
const { User, Store, Rating } = require('../models/associations');
const bcrypt = require('bcryptjs');

const seedDatabase = async () => {
  try {
    // Create admin user
    const adminUser = await User.create({
      name: 'System Administrator Account',
      email: 'admin@storerating.com',
      password: 'Admin123!',
      address: '123 Admin Street, Admin City, AC 12345, Administrative District, Country',
      role: 'admin'
    });

    // Create store owners
    const storeOwner1 = await User.create({
      name: 'John Smith Store Owner Account',
      email: 'owner1@storerating.com',
      password: 'Owner123!',
      address: '456 Store Owner Lane, Business District, BD 67890, Commerce City, Country',
      role: 'store_owner'
    });

    const storeOwner2 = await User.create({
      name: 'Sarah Johnson Store Owner Profile',
      email: 'owner2@storerating.com',
      password: 'Owner456!',
      address: '789 Business Boulevard, Shopping Center, SC 11111, Retail Town, Country',
      role: 'store_owner'
    });

    // Create normal users
    const normalUsers = [];
    for (let i = 1; i <= 5; i++) {
      const user = await User.create({
        name: `Regular Customer Number ${i.toString().padStart(2, '0')} User Account`,
        email: `user${i}@storerating.com`,
        password: 'User123!',
        address: `${100 + i} Customer Street, Residential Area, RA ${20000 + i}, User City, Country`,
        role: 'user'
      });
      normalUsers.push(user);
    }

    // Create stores
    const store1 = await Store.create({
      name: 'Premium Electronics And Technology Store',
      email: 'contact@premiumelectronics.com',
      address: '101 Tech Avenue, Electronics District, ED 30001, Innovation City, Country',
      ownerId: storeOwner1.id
    });

    const store2 = await Store.create({
      name: 'Fashion Forward Clothing And Accessories',
      email: 'info@fashionforward.com',
      address: '202 Style Street, Fashion Quarter, FQ 30002, Design City, Country',
      ownerId: storeOwner2.id
    });

    const store3 = await Store.create({
      name: 'Organic Food Market And Grocery Store',
      email: 'hello@organicfoodmarket.com',
      address: '303 Fresh Lane, Organic District, OD 30003, Health City, Country',
      ownerId: storeOwner1.id
    });

    // Create some ratings
    const stores = [store1, store2, store3];
    const ratings = [];

    // Generate random ratings from normal users
    for (const store of stores) {
      // Random number of ratings per store (2-5)
      const numRatings = Math.floor(Math.random() * 4) + 2;
      const selectedUsers = normalUsers
        .sort(() => 0.5 - Math.random())
        .slice(0, numRatings);

      for (const user of selectedUsers) {
        const rating = Math.floor(Math.random() * 5) + 1;
        const ratingRecord = await Rating.create({
          userId: user.id,
          storeId: store.id,
          rating
        });
        ratings.push(ratingRecord);
      }
    }

    // Update store average ratings
    for (const store of stores) {
      const storeRatings = ratings.filter(r => r.storeId === store.id);
      if (storeRatings.length > 0) {
        const average = storeRatings.reduce((sum, r) => sum + r.rating, 0) / storeRatings.length;
        store.averageRating = average.toFixed(1);
        await store.save();
      }
    }

    console.log('Database seeded successfully!');
    console.log('\nLogin Credentials:');
    console.log('Admin: admin@storerating.com / Admin123!');
    console.log('Store Owner 1: owner1@storerating.com / Owner123!');
    console.log('Store Owner 2: owner2@storerating.com / Owner456!');
    console.log('Normal Users: user1@storerating.com to user5@storerating.com / User123!');

  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
};

module.exports = seedDatabase;

// Run seeder if called directly
if (require.main === module) {
  const sequelize = require('../config/database');
  require('../models/associations');
  
  sequelize.sync({ force: true })
    .then(() => {
      console.log('Database tables created');
      return seedDatabase();
    })
    .then(() => {
      console.log('Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}