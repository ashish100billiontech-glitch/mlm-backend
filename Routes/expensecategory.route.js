const express = require('express');
const ExpenseCategoryRoute = express.Router();
const { expenseCategory } = require('../models');
require('dotenv').config();

ExpenseCategoryRoute.post("/:id", async (req, res) => {
    const { catgeory, status, user_id, user_name, } = req.body;
    const userId = req.params.id
    if (userId === process.env.PARAMS) {

        try {
            const new_department = await expenseCategory.create({
                catgeory, status, user_id, user_name,
            });
            return res.status(200).send({ message: "Expensecategory created successfully", new_department });
        } catch (error) {
            console.log(error);
            return res.status(500).send({ message: "Error", error });
        }
    } else {
        // console.log(error);
        return res.status(500).send({ message: "Error occured" });
    }
});

ExpenseCategoryRoute.get('/all/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        const alldepartment = await expenseCategory.findAll({ where: { user_id: req.params.id } })
        return res.status(200).send(alldepartment);

    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

ExpenseCategoryRoute.get('/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const alldepartment = await expenseCategory.findAll({})
            return res.status(200).send(alldepartment);
        } else {
            const Department = await expenseCategory.findOne({ where: { id: userId } })
            return res.status(200).send(Department);
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error occured", error });
    }
})

ExpenseCategoryRoute.put('/change/:id', async (req, res) => {
    try {
        const userId = req.params.id;
        const updateData = req.body; // dynamically update fields based on the request body

        // Update the user based on phone number (or other unique identifier)
        const [affectedRows] = await expenseCategory.update(
            updateData,
            { where: { id: userId } }
        );

        if (affectedRows === 1) {
            // Fetch the updated user details
            const updatedDepartment = await expenseCategory.findOne({
                where: { id: userId }
            });

            return res.status(200).send({
                message: 'Expensecategory updated successfully',
            });
        } else {
            return res.status(404).send({
                message: 'Expensecategory not found or no change in data'
            });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({
            message: "Error occurred",
            error
        });
    }
});

ExpenseCategoryRoute.delete('/:id', async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const Department = await expenseCategory.findByPk(userId);

        if (!Department) {
            return res.status(404).json({
                isError: true,
                message: 'Expensecategory not found',
            });
        }

        // Delete user from database
        await Department.destroy();

        // Get the remaining users
        const remainingDepartment = await expenseCategory.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'Expensecategory deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }
});

module.exports = ExpenseCategoryRoute;