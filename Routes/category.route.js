const verifyToken = require("../middleware/auth.middleware");
const { sequelize, allcategory } = require("../models");
const express = require("express");
const CategoryRoute = express.Router();
require('dotenv').config();
const { Op } = require("sequelize");



CategoryRoute.post("/addcategory/:id",
    // verifyToken(["Admin"]), 
    async (req, res) => {
        const { category, status, icon, position, main_name, main_id } = req.body;
        const userId = req.params.id;

        try {
            if (userId === process.env.PARAMS) {
                // Check if a category with the same position already exists
                const existingCategory = await allcategory.findOne({where: {
                    position,
                    main_id
                }});

                if (existingCategory) {
                    return res.status(400).send({ message: "Position already exists" });
                }

                const new_category = await allcategory.create({
                    category,
                    status,
                    icon,
                    position,
                    main_name,
                    main_id
                });

                return res.status(200).send({ message: "Category created successfully", new_category });
            } else {
                return res.status(403).send({ message: "Unauthorized access" });
            }
        } catch (error) {
            console.error("Error:", error);
            return res.status(500).send({ message: "Internal server error" });
        }
    });


CategoryRoute.get('/getcategory/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const allCategory = await allcategory.findAll({})
            return res.status(200).send(allCategory);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})


CategoryRoute.get('/getdata/category/:id',
    // verifyToken(["Admin"]), 
    async (req, res) => {
        try {
            const userId = req.params.id;
            const allCategory = await allcategory.findAll({ where: { main_id: userId } })
            return res.status(200).send(allCategory);

        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error occured", error });
        }
    })

CategoryRoute.delete('/delete-category/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const deletedCategory = await allcategory.destroy({
            where: { id: userId }
        });

        if (deletedCategory) {
            const remainingCategory = await allcategory.findAll({});
            return res.status(200).send({ message: 'Category deleted successfully', remainingCategory });
        } else {
            return res.status(404).send({ message: 'Category not found' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});


CategoryRoute.put('/update/:id', async (req, res) => {
    try {
        const categoryId = req.params.id;
        const updateData = req.body;

        // Optional: parse movie field
        if (updateData.movie) {
            updateData.movie = typeof updateData.movie === 'string' ? JSON.parse(updateData.movie) : updateData.movie;
        }

        // Check if position is being updated
      //  if (updateData.position && updateData.main_id) {
         //   const existingCategory = await allcategory.findOne({
          //      where: {
           //         position: updateData.position,
           //         main_id: updateData.main_id,
           //         id: { [Op.ne]: categoryId } // Exclude the current category from the check
            //    }
         //   });

          //  if (existingCategory) {
           //     return res.status(400).send({ message: "Position already exists for this user" });
         //   }
      //  }

        const updatedCategory = await allcategory.update(updateData, {
            where: { id: categoryId }
        });

        if (updatedCategory[0] === 1) {
            const remainingCategory = await allcategory.findAll();
            return res.status(200).send({ message: 'Category updated successfully', remainingCategory });
        } else {
            return res.status(404).send({ message: 'Category not found or no change in data' });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
});



CategoryRoute.patch('/toggle-status/:id', async (req, res) => {
    try {
        const categoryId = req.params.id;

        // Fetch current category
        const category = await allcategory.findByPk(categoryId);

        if (!category) {
            return res.status(404).json({ isError: true, message: 'Category not found' });
        }

        // Toggle the status (assumes status is 'Active' or 'Inactive')
        const newStatus = category.status === 'Active' ? 'Inactive' : 'Active';

        await allcategory.update(
            { status: newStatus },
            { where: { id: categoryId } }
        );

        return res.status(200).json({
            isError: false,
            message: `Status updated to ${newStatus}`,
            status: newStatus
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({ isError: true, message: "Error toggling status", error });
    }
});


CategoryRoute.get('/single/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        let new_category = await allcategory.findByPk(userId)
        return res.status(200).send(new_category);
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occurred", error });
    }
})
module.exports = CategoryRoute;