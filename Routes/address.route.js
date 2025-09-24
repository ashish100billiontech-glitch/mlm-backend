const { sequelize, address } = require("../models");
const express = require("express")
const AddressRoute = express.Router();

AddressRoute.post("/", async (req, res) => {
    try {
        const { location_user, user_id, flatno, floor, area,email, landmark, name, number,latitude,longitude,status
            ,new_address, city, pincode,user_name,main_id
         } = req.body

        const data = await address.create({
            location_user,
            user_id,
            user_name,
            flatno,
            landmark,
            email,
            name,
            number,
            latitude,
            longitude,
            // floor and area are optional, so only include them if provided
            ...(floor && { floor }),
            ...(area && { area }),
            status,
            new_address, city, pincode,main_id
        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
})

AddressRoute.put("/:id", async (req, res) => {
    try {
      
          
        const data = await address.upsert({id:req.params.id,
        ...req.body
        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
});

// Reset all previous default addresses for a user
AddressRoute.patch("/reset-default/:type/:userId", async (req, res) => {
  const { type, userId } = req.params;

  const field =
    type === "shipping" ? "defaultaddressS" : "defaultaddressB";

  try {
    await address.update(
      { [field]: false },
      { where: { user_id: userId } }
    );
    res.status(200).json({ isError: false, message: "Defaults cleared" });
  } catch (error) {
    res.status(400).json({ isError: true, error });
  }
});

AddressRoute.get("/:id", async (req, res) => {
    try {
        let userId = req.params.id;
        const user = await address.findAll({ where: { user_id: userId } })

        return res.status(200).json({
            isError: false,
            user,
        })
    } catch (error) {
        console.log(error)
        return res.status(400).json({
            isError: true,
            error,
        })
    }
})



AddressRoute.get("/single/:id", async (req, res) => {
    try {
        let userId = req.params.id;
        const user = await address.findByPk(userId);
        
        if (!user) {
            return res.status(404).json({
                isError: true,
                message: "User not found",
            });
        }

        return res.status(200).json({
            isError: false,
            user,
        });
    }catch (error) {
        console.log(error);
        return res.status(500).json({
            isError: true,
            error: error,
        });
    }
});

AddressRoute.get("/singleaddress/:id", async (req, res) => {
    try {
        let userId = req.params.id;
        const user = await address.findOne({ where: { user_id: userId } });

        if (!user) {
            return res.status(404).json({
                isError: true,
                message: "User not found",
            });
        }

        return res.status(200).json({
            isError: false,
            user,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            isError: true,
            error: error,
        });
    }
});


AddressRoute.delete("/:id", async (req, res) => {
    try {
        const id = parseInt(req.params.id); // Convert id to integer

        // Find the address by ID
        const addressToDelete = await address.findByPk(id);

        // Check if the address exists
        if (!addressToDelete) {
            return res.status(404).json({
                isError: true,
                message: "Address not found.",
            });
        }

        // Delete the address
        await addressToDelete.destroy();

        return res.status(200).json({
            isError: false,
            message: "Address deleted successfully.",
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            isError: true,
            error: error.message,
        });
    }
});


AddressRoute.put("/:id", async (req, res) => {
    try {
      
          
        const data = await address.upsert({id:req.params.id,
        ...req.body
        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
});

// Reset all previous default addresses for a user
AddressRoute.patch("/reset-default/:type/:userId", async (req, res) => {
  const { type, userId } = req.params;

  const field =
    type === "shipping" ? "defaultaddressS" : "defaultaddressB";

  try {
    await address.update(
      { [field]: false },
      { where: { user_id: userId } }
    );
    res.status(200).json({ isError: false, message: "Defaults cleared" });
  } catch (error) {
    res.status(400).json({ isError: true, error });
  }
});

AddressRoute.patch("/:id", async (req, res) => {
    try {
      
          
        const data = await address.upsert({id:req.params.id,
        ...req.body
        });
        res.status(200).json({
            isError: false,
            data,
        })
    } catch (error) {
        res.status(400).json({
            isError: true,
            error,
        })
    }
});

AddressRoute.get('/distance', async (req, res) => {
    const { origins, destinations } = req.query;
     // Replace with your API key
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${origins}&destinations=${destinations}&key=${apikey}`;
  
    try {
        const response = await axios.get(url);
        res.json(response.data);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch distance data' });
    }
  })
module.exports = AddressRoute;