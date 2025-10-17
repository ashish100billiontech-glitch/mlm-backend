// Routes/attribute.routes.js
const express = require('express');
const AttributeRoute = express.Router();
const { Attributes, Terms } = require('../models'); // Correct import
require('dotenv').config();

// Create an attribute with multiple terms
AttributeRoute.post("/:id", async (req, res) => {
    try {
        const { name, slug, terms,user_id,user_name } = req.body; // Expecting terms to be an array
        const userId = req.params.id;

        if (userId === process.env.PARAMS) {
            // Create the attribute
            const attribute = await Attributes.create({ name, slug,user_id,user_name });

            // Create associated terms
            if (terms && Array.isArray(terms)) {
                const termPromises = terms.map(async (term) => {
                    return await Terms.create({
                        attributeId: attribute.id, // Associate term with the created attribute
                        name: term.name,
                        slug: term.slug || term.name.toLowerCase() // Use the term color as the slug if not provided
                    });
                });
                await Promise.all(termPromises);
            }

            return res.status(200).send({ message: "Attribute and terms created successfully", attribute });
        } else {
            return res.status(403).send({ message: "Unauthorized" });
        }
        
    } catch (error) {
        console.log(error); 
        return res.status(500).send({ message: "Error", error });
    }
});

// Fetch an attribute along with its terms
AttributeRoute.get("/:id", async (req, res) => {
    try {
        const attributeId = req.params.id;

        // Fetch attribute with associated terms
        const attribute = await Attributes.findOne({
            where: { id: attributeId },
            include: {
                model: Terms,
                as: 'terms'
            }
        });

        if (!attribute) {
            return res.status(404).send({ message: "Attribute not found" });
        }

        return res.status(200).send(attribute);
        
    } catch (error) {
        console.log(error); 
        return res.status(500).send({ message: "Error", error });
    }
});

// Fetch all attributes along with their terms
AttributeRoute.get("/getdata/:id", async (req, res) => {
    try {
        const attributes = await Attributes.findAll({
			where: { user_id: req.params.id },
            include: {
                model: Terms,
                as: 'associatedTerms' // Must match the alias in Attributes.hasMany(...)
            }
        });

        if (!attributes || attributes.length === 0) {
            return res.status(404).send(attributes);
        }

        return res.status(200).send(attributes);
        
    } catch (error) {
        console.log(error);
        return res.status(500).send({ message: "Error", error });
    }
});

AttributeRoute.put("/toggle/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status || !["Active", "Inactive"].includes(status)) {
            return res.status(400).json({ message: "Invalid status value" });
        }

        const attribute = await Attributes.findByPk(id);
        if (!attribute) {
            return res.status(404).json({ message: "Attribute not found" });
        }

        await attribute.update({ status });

        return res.status(200).json({ message: `Status updated to ${status}` });
    } catch (error) {
        console.error("Error updating attribute status:", error);
        return res.status(500).json({ message: "Internal Server Error" });
    }
});


AttributeRoute.put("/single/:id", async (req, res) => {
    try {
        // Find the attribute by its ID
        const attribute = await Attributes.findOne({
          where:{  id: req.params.id}
        });

        if (!attribute) {
            return res.status(404).send({ message: "Attribute not found" });
        }

        // Update the fields
        attribute.name = req.body.name || attribute.name;
       // attribute.slug = req.body.slug || attribute.slug;

        // Save the updated attribute
        await attribute.save();

        return res.status(200).send({ message: "Attribute updated successfully", attribute });
    } catch (error) {
        return res.status(500).send({ message: "Error", error });
    }
});

AttributeRoute.delete("/:id", async (req, res) => {
        try {
            const userId = req.params.id;
    
            // Find the user by ID
            const attributedelete = await Attributes.findByPk(userId);
    
            if (!attributedelete) {
                return res.status(404).json({
                    isError: true,
                    message: 'Attributes not found',
                });
            }
    
            // Delete user from database
            await attributedelete.destroy();
    
            // Get the remaining users
            const remainingSports = await Attributes.findAll({});
    
            return res.status(200).json({
                isError: false,
                message: 'Attributes deleted successfully',
            });
        } catch (error) {
            console.error(error);
            return res.status(500).json({
                isError: true,
                error: 'Internal server error',
            });
        }
   
});


AttributeRoute.get("/single/:id",async(req,res)=>{
    try {
        const attributesSingle=await Attributes.findOne({
            id:req.params.id
        })
        return res.status(200).send(attributesSingle);
    } catch (error) {
        return res.status(500).send({ message: "Error", error });
    }
})




module.exports = AttributeRoute;
