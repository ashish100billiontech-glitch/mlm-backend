const express = require('express');
const TermsRoute = express.Router();
const { Terms } = require('../models');
require('dotenv').config();
const multer = require('multer');
const path = require('path');
const fs = require('fs');


TermsRoute.post("/:id", async (req, res) => {
    try {
        const { name, slug, attributeId,unit} = req.body;
        const userId = req.params.id;
        if (userId === process.env.PARAMS) {
            const postTerms = await Terms.create({
                name, slug, attributeId,unit
            })
            return res.status(200).send({ message: "Terms created successfully", postTerms });
        }
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error", error });
    }
})

TermsRoute.put("/single/:id", async (req, res) => {
    try {
        // Find the attribute by its ID
        const terms = await Terms.findOne({where:{
            id: req.params.id
        }});

        if (!terms) {
            return res.status(404).send({ message: "Terms not found" });
        }

        // Update the fields
        terms.name = req.body.name || terms.name;
        terms.slug = req.body.slug || terms.slug;
        terms.attributeId=req.body.attributeId || terms.attributeId;
        terms.unit=req.body.unit ||terms.unit

        // Save the updated terms
        await terms.save();

        return res.status(200).send({ message: "Terms updated successfully", terms });
    } catch (error) {
        console.log(error)
        return res.status(500).send({ message: "Error", error });
    }
});

TermsRoute.delete("/:id", async (req, res) => {
    try {
        const userId = req.params.id;

        // Find the user by ID
        const termsdelete = await Terms.findByPk(userId);

        if (!termsdelete) {
            return res.status(404).json({
                isError: true,
                message: 'Attributes not found',
            });
        }

        // Delete user from database
        await termsdelete.destroy();

        // Get the remaining users
        const remainingTerms = await Terms.findAll({});

        return res.status(200).json({
            isError: false,
            message: 'Terms deleted successfully',
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            isError: true,
            error: 'Internal server error',
        });
    }

});

TermsRoute.put("/toggle/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !["Active", "Inactive"].includes(status)) {
            return res.status(400).json({ message: "Invalid status value" });
        }

        const attribute = await Terms.findByPk(id);
        if (!attribute) {
            return res.status(404).json({ message: "terms not found" });
        }

        await attribute.update({ status });

        return res.status(200).json({ message: `Status updated to ${status}` });
    } catch (error) {
        console.error("Error updating attribute status:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
});

TermsRoute.get("/single/:id", async (req, res) => {
    try {
        const termsSingle = await Terms.findOne({where:{
            id: req.params.id
        }})
        return res.status(200).send(termsSingle);
    } catch (error) {
        return res.status(500).send({ message: "Error", error });
    }
})

TermsRoute.get("/:attributeId", async (req, res) => {
    try {
        const { attributeId } = req.params;

        const terms = await Terms.findAll({
            where: { attributeId } // Fetch all terms where attributeId matches
        });

        if (!terms.length) {
            return res.status(404).send([]);
        }

        return res.status(200).send(terms); // Return the array of terms
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error", error });
    }
});







module.exports = TermsRoute;