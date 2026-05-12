import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';
import 'dart:io';
import 'package:image_picker/image_picker.dart';

void main() {
  runApp(MyApp());
}

const String baseUrl = "http://127.0.0.1:8000/api";

//////////////////////////// THEME CONTROLLER //////////////////////////////
class ThemeController extends ChangeNotifier {
  bool isDark = false;

  void toggleTheme() {
    isDark = !isDark;
    notifyListeners();
  }
}

ThemeController themeController = ThemeController();

//////////////////////////// APP //////////////////////////////
class MyApp extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: themeController,
      builder: (context, _) {
        return MaterialApp(
          debugShowCheckedModeBanner: false,
          themeMode: themeController.isDark ? ThemeMode.dark : ThemeMode.light,
          theme: ThemeData(
            colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
            useMaterial3: true,
          ),
          darkTheme: ThemeData.dark(useMaterial3: true),
          home: LoginScreen(),
        );
      },
    );
  }
}

//////////////////////////// LOGIN //////////////////////////////
class LoginScreen extends StatefulWidget {
  @override
  _LoginScreenState createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final login = TextEditingController();
  final password = TextEditingController();

  bool isLoading = false;

  Future<void> loginUser() async {
    setState(() => isLoading = true);

    try {
      var res = await http.post(
        Uri.parse("$baseUrl/login"),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({
          "login": login.text.trim(),
          "password": password.text.trim(),
        }),
      );

      var data = jsonDecode(res.body);

      if (res.statusCode == 200 && data['user'] != null) {
        // 🔥 ROLE CHECK (SAFE)
        if (data['user']['role'] == 'admin') {
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(builder: (_) => AdminDashboard()),
          );
        } else {
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(
              builder: (_) => CarListScreen(user: data['user']),
            ),
          );
        }
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(data['message'] ?? "Login Failed")),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text("Server Error")));
    }

    setState(() => isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Padding(
        padding: EdgeInsets.all(20),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text("🚗 Car Rental", style: TextStyle(fontSize: 28)),

            SizedBox(height: 20),

            TextField(
              controller: login,
              decoration: InputDecoration(
                labelText: "Email or Username",
                border: OutlineInputBorder(),
              ),
            ),

            SizedBox(height: 10),

            TextField(
              controller: password,
              obscureText: true,
              decoration: InputDecoration(
                labelText: "Password",
                border: OutlineInputBorder(),
              ),
            ),

            SizedBox(height: 20),

            isLoading
                ? CircularProgressIndicator()
                : ElevatedButton.icon(
                    onPressed: loginUser,
                    icon: Icon(Icons.login),
                    label: Text("Login"),
                    style: ElevatedButton.styleFrom(
                      padding: EdgeInsets.symmetric(
                        horizontal: 30,
                        vertical: 12,
                      ),
                      shape: StadiumBorder(),
                    ),
                  ),

            TextButton(
              onPressed: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => RegisterScreen()),
                );
              },
              child: Text("Register"),
            ),
          ],
        ),
      ),
    );
  }
}

//////////////////////////// REGISTER //////////////////////////////
class RegisterScreen extends StatefulWidget {
  @override
  _RegisterScreenState createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final name = TextEditingController();
  final email = TextEditingController();
  final username = TextEditingController();
  final password = TextEditingController();

  Future<void> registerUser() async {
    await http.post(
      Uri.parse("$baseUrl/register"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({
        "name": name.text,
        "email": email.text,
        "username": username.text,
        "password": password.text,
      }),
    );

    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Register")),
      body: Padding(
        padding: EdgeInsets.all(20),
        child: Column(
          children: [
            TextField(
              controller: name,
              decoration: InputDecoration(labelText: "Name"),
            ),
            TextField(
              controller: email,
              decoration: InputDecoration(labelText: "Email"),
            ),
            TextField(
              controller: username,
              decoration: InputDecoration(labelText: "Username (optional)"),
            ),
            TextField(
              controller: password,
              obscureText: true,
              decoration: InputDecoration(labelText: "Password"),
            ),
            SizedBox(height: 20),
            ElevatedButton(onPressed: registerUser, child: Text("Register")),
          ],
        ),
      ),
    );
  }
}

//////////////////////////// ADMIN DASHBOARD (FINAL CLEAN) //////////////////////////////
class AdminDashboard extends StatefulWidget {
  @override
  _AdminDashboardState createState() => _AdminDashboardState();
}

class _AdminDashboardState extends State<AdminDashboard> {
  int hoveredIndex = -1;

  ////////////////////////////////// LOGOUT //////////////////////////////////
  void logout() {
    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => LoginScreen()),
      (route) => false,
    );
  }

  ////////////////////////////////// CARD BUILDER //////////////////////////////////
  Widget buildCard({
    required int index,
    required IconData icon,
    required String title,
    required Color color,
    required VoidCallback onTap,
  }) {
    bool isHovered = hoveredIndex == index;

    return MouseRegion(
      onEnter: (_) => setState(() => hoveredIndex = index),
      onExit: (_) => setState(() => hoveredIndex = -1),
      child: AnimatedScale(
        duration: Duration(milliseconds: 200),
        scale: isHovered ? 1.05 : 1,
        child: AnimatedOpacity(
          duration: Duration(milliseconds: 200),
          opacity: hoveredIndex == -1 || isHovered ? 1 : 0.4,
          child: GestureDetector(
            onTap: onTap,
            child: Container(
              width: 200,
              height: 140,
              decoration: BoxDecoration(
                color: color,
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  if (isHovered)
                    BoxShadow(
                      color: color.withOpacity(0.6),
                      blurRadius: 20,
                      spreadRadius: 2,
                    ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(icon, size: 40, color: Colors.white),
                  SizedBox(height: 10),
                  Text(
                    title,
                    style: TextStyle(color: Colors.white, fontSize: 18),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text("Admin Dashboard"),
        actions: [
          IconButton(
            icon: Icon(Icons.dark_mode),
            onPressed: () => themeController.toggleTheme(),
          ),
          IconButton(icon: Icon(Icons.logout), onPressed: logout),
        ],
      ),
      body: Center(
        child: Wrap(
          spacing: 20,
          runSpacing: 20,
          children: [
            ////////////////////////////////// CARS //////////////////////////////////
            buildCard(
              index: 0,
              icon: Icons.directions_car,
              title: "Cars",
              color: Colors.blue,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => AdminCarsScreen()),
                );
              },
            ),

            ////////////////////////////////// USERS Card //////////////////////////////////
            buildCard(
              index: 1,
              icon: Icons.people,
              title: "Users",
              color: Colors.green,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => AdminUsersScreen()),
                );
              },
            ),

            ////////////////////////////////// RENTALS //////////////////////////////////
            buildCard(
              index: 2,
              icon: Icons.book,
              title: "Rentals",
              color: Colors.orange,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => AdminRentalsScreen()),
                );
              },
            ),

            ////////////////////////////////// STATS //////////////////////////////////
            buildCard(
              index: 3,
              icon: Icons.bar_chart,
              title: "Stats",
              color: Colors.purple,
              onTap: () {
                Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => AdminStatsScreen()),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

//////////////////////////// ADMIN CARS //////////////////////////////
class AdminCarsScreen extends StatefulWidget {
  @override
  _AdminCarsScreenState createState() => _AdminCarsScreenState();
}

class _AdminCarsScreenState extends State<AdminCarsScreen> {
  List cars = [];

  final nameController = TextEditingController();
  final brandController = TextEditingController();
  final priceController = TextEditingController();

  File? selectedImage;

  ////////////////////////////////// FETCH //////////////////////////////////
  Future<void> fetchCars() async {
    var res = await http.get(Uri.parse("$baseUrl/cars"));

    if (res.statusCode == 200) {
      cars = jsonDecode(res.body);
      setState(() {});
    }
  }

  ////////////////////////////////// PICK IMAGE //////////////////////////////////
  Future<void> pickImage() async {
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery);

    if (picked != null) {
      setState(() {
        selectedImage = File(picked.path);
      });
    }
  }

  ////////////////////////////////// ADD CAR //////////////////////////////////
  Future<void> addCar() async {
    int? price = int.tryParse(priceController.text);

    if (nameController.text.isEmpty ||
        brandController.text.isEmpty ||
        price == null) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text("Fill all fields")));
      return;
    }

    var request = http.MultipartRequest("POST", Uri.parse("$baseUrl/cars"));
    request.headers['Accept'] = 'application/json'; // ✅ ADD THIS LINE

    request.fields['car_name'] = nameController.text;
    request.fields['brand'] = brandController.text;
    request.fields['price_per_day'] = price.toString();

    if (selectedImage != null) {
      request.files.add(
        await http.MultipartFile.fromPath('image', selectedImage!.path),
      );
    }

    var res = await request.send();
    var body = await res.stream.bytesToString(); // ✅ ADD THIS
    print("STATUS: ${res.statusCode}");
    print("BODY: $body");

    if (res.statusCode == 200 || res.statusCode == 201) {
      Navigator.pop(context);
      clearFields();
      fetchCars();
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text("Car Added")));
    }
  }

  ////////////////////////////////// UPDATE //////////////////////////////////
  Future<void> updateCar(int id) async {
    int? price = int.tryParse(priceController.text);

    var request = http.MultipartRequest("POST", Uri.parse("$baseUrl/cars/$id"));

    request.fields['_method'] = "PUT";
    request.fields['car_name'] = nameController.text;
    request.fields['brand'] = brandController.text;
    request.fields['price_per_day'] = price.toString();

    if (selectedImage != null) {
      request.files.add(
        await http.MultipartFile.fromPath('image', selectedImage!.path),
      );
    }

    var res = await request.send();

    if (res.statusCode == 200) {
      Navigator.pop(context);
      clearFields();
      fetchCars();
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text("Car Updated")));
    }
  }

  ////////////////////////////////// DELETE //////////////////////////////////
  Future<void> deleteCar(int id) async {
    await http.delete(Uri.parse("$baseUrl/cars/$id"));
    fetchCars();
  }

  ////////////////////////////////// CONFIRM DELETE //////////////////////////////////
  void confirmDelete(int id) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Delete Car"),
        content: Text("Are you sure?"),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text("Cancel"),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () {
              Navigator.pop(context);
              deleteCar(id);
            },
            child: Text("Delete"),
          ),
        ],
      ),
    );
  }

  ////////////////////////////////// CLEAR //////////////////////////////////
  void clearFields() {
    nameController.clear();
    brandController.clear();
    priceController.clear();
    selectedImage = null;
  }

  ////////////////////////////////// ADD DIALOG //////////////////////////////////
  void showAddDialog() {
    clearFields();

    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Add Car"),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameController,
              decoration: InputDecoration(labelText: "Car Name"),
            ),
            TextField(
              controller: brandController,
              decoration: InputDecoration(labelText: "Brand"),
            ),
            TextField(
              controller: priceController,
              decoration: InputDecoration(labelText: "Price"),
            ),

            SizedBox(height: 10),

            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: selectedImage != null
                    ? Colors.green
                    : Colors.indigo,
              ),
              onPressed: pickImage,
              child: Text(
                selectedImage != null ? "Image Selected ✓" : "Pick Image",
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text("Cancel"),
          ),
          ElevatedButton(onPressed: addCar, child: Text("Add")),
        ],
      ),
    );
  }

  ////////////////////////////////// EDIT DIALOG //////////////////////////////////
  void showEditDialog(Map car) {
    nameController.text = car['car_name'];
    brandController.text = car['brand'] ?? "";
    priceController.text = car['price_per_day'].toString();
    selectedImage = null;

    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Edit Car"),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameController),
            TextField(controller: brandController),
            TextField(controller: priceController),

            SizedBox(height: 10),

            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: selectedImage != null
                    ? Colors.green
                    : Colors.indigo,
              ),
              onPressed: pickImage,
              child: Text(
                selectedImage != null ? "Image Selected ✓" : "Change Image",
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text("Cancel"),
          ),
          ElevatedButton(
            onPressed: () => updateCar(car['id']),
            child: Text("Update"),
          ),
        ],
      ),
    );
  }

  ////////////////////////////////// INIT //////////////////////////////////
  @override
  void initState() {
    super.initState();
    fetchCars();
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text("🚗 Manage Cars"),
        actions: [IconButton(icon: Icon(Icons.add), onPressed: showAddDialog)],
      ),

      body: Padding(
        padding: EdgeInsets.all(15),
        child: GridView.builder(
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 4,
            crossAxisSpacing: 15,
            mainAxisSpacing: 15,
            childAspectRatio: 0.8,
          ),
          itemCount: cars.length,
          itemBuilder: (_, i) {
            var c = cars[i];

            return HoverCard(
              child: Container(
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [BoxShadow(color: Colors.black12, blurRadius: 8)],
                ),
                child: Column(
                  children: [
                    Expanded(
                      child: ClipRRect(
                        borderRadius: BorderRadius.vertical(
                          top: Radius.circular(20),
                        ),
                        child: c['image'] != null
                            ? Image.network(
                                "http://127.0.0.1:8000/storage/${c['image']}",
                                fit: BoxFit.cover,
                                width: double.infinity,
                              )
                            : Icon(Icons.car_rental, size: 50),
                      ),
                    ),

                    Text(
                      c['car_name'],
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),
                    Text("PKR ${c['price_per_day']}"),

                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        IconButton(
                          icon: Icon(Icons.edit, color: Colors.blue),
                          onPressed: () => showEditDialog(c),
                        ),
                        IconButton(
                          icon: Icon(Icons.delete, color: Colors.red),
                          onPressed: () => confirmDelete(c['id']),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

//////////////////////////// HOVER //////////////////////////////////
class HoverCard extends StatefulWidget {
  final Widget child;
  HoverCard({required this.child});

  @override
  _HoverCardState createState() => _HoverCardState();
}

class _HoverCardState extends State<HoverCard> {
  bool hover = false;

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      onEnter: (_) => setState(() => hover = true),
      onExit: (_) => setState(() => hover = false),
      child: AnimatedScale(
        duration: Duration(milliseconds: 200),
        scale: hover ? 1.05 : 1,
        child: widget.child,
      ),
    );
  }
}

//////////////////////////// ADMIN USERS //////////////////////////////
class AdminUsersScreen extends StatefulWidget {
  @override
  _AdminUsersScreenState createState() => _AdminUsersScreenState();
}

class _AdminUsersScreenState extends State<AdminUsersScreen> {
  List users = [];

  ////////////////////////////////// FETCH //////////////////////////////////
  Future<void> fetchUsers() async {
    var res = await http.get(Uri.parse("$baseUrl/users"));

    if (res.statusCode == 200) {
      users = jsonDecode(res.body);
      setState(() {});
    }
  }

  ////////////////////////////////// DELETE //////////////////////////////////
  Future<void> deleteUser(int id) async {
    await http.delete(Uri.parse("$baseUrl/users/$id"));
    fetchUsers();
  }

  ////////////////////////////////// CONFIRM DELETE //////////////////////////////////
  void confirmDelete(int id) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Delete User"),
        content: Text("Are you sure?"),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text("Cancel"),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () {
              Navigator.pop(context);
              deleteUser(id);
            },
            child: Text("Delete"),
          ),
        ],
      ),
    );
  }

  ////////////////////////////////// ROLE TOGGLE //////////////////////////////////
  Future<void> toggleRole(Map user) async {
    String newRole = user['role'] == 'admin' ? 'user' : 'admin';

    await http.put(
      Uri.parse("$baseUrl/users/${user['id']}/role"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({"role": newRole}),
    );

    fetchUsers();
  }

  ////////////////////////////////// INIT //////////////////////////////////
  @override
  void initState() {
    super.initState();
    fetchUsers();
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("👤 Users")),

      body: users.isEmpty
          ? Center(child: Text("No users found"))
          : ListView.builder(
              itemCount: users.length,
              itemBuilder: (_, i) {
                var u = users[i];

                return Card(
                  margin: EdgeInsets.all(10),
                  child: ListTile(
                    ////////////////////////////////// CLICK → HISTORY //////////////////////////////////
                    onTap: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => UserHistoryScreen(user: u),
                        ),
                      );
                    },

                    leading: CircleAvatar(child: Icon(Icons.person)),

                    title: Text(
                      u['name'],
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),

                    ////////////////////////////////// SUBTITLE //////////////////////////////////
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(height: 4),
                        Text(u['email']),
                        Text("@${u['username'] ?? ''}"),

                        SizedBox(height: 4),

                        Text(
                          "Role: ${u['role']}",
                          style: TextStyle(
                            fontWeight: FontWeight.w500,
                            color: u['role'] == 'admin'
                                ? Colors.green
                                : Colors.grey,
                          ),
                        ),
                      ],
                    ),

                    ////////////////////////////////// ACTIONS //////////////////////////////////
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        ////////////////////////////////// ROLE //////////////////////////////////
                        IconButton(
                          icon: Icon(Icons.security, color: Colors.blue),
                          onPressed: () => toggleRole(u),
                        ),

                        ////////////////////////////////// DELETE //////////////////////////////////
                        IconButton(
                          icon: Icon(Icons.delete, color: Colors.red),
                          onPressed: () => confirmDelete(u['id']),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
    );
  }
}

//////////////////////////// USER HISTORY(Admin Screen) //////////////////////////////
class UserHistoryScreen extends StatefulWidget {
  final Map user;

  UserHistoryScreen({required this.user});

  @override
  _UserHistoryScreenState createState() => _UserHistoryScreenState();
}

class _UserHistoryScreenState extends State<UserHistoryScreen> {
  List history = [];

  ////////////////////////////////// FETCH //////////////////////////////////
  Future<void> fetchHistory() async {
    var res = await http.get(
      Uri.parse("$baseUrl/users/${widget.user['id']}/history"),
    );

    if (res.statusCode == 200) {
      history = jsonDecode(res.body);
      setState(() {});
    }
  }

  ////////////////////////////////// INIT //////////////////////////////////
  @override
  void initState() {
    super.initState();
    fetchHistory();
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("${widget.user['name']} History")),

      body: history.isEmpty
          ? Center(child: Text("No history found"))
          : ListView.builder(
              itemCount: history.length,
              itemBuilder: (_, i) {
                var r = history[i];

                return Card(
                  margin: EdgeInsets.all(10),
                  child: ListTile(
                    title: Text(
                      r['car'] != null ? r['car']['car_name'] : "Unknown Car",
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),

                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(height: 5),
                        Text("Rent: ${r['rent_date']}"),
                        Text("Return: ${r['return_date']}"),
                        Text(
                          "Status: ${r['status']}",
                          style: TextStyle(
                            color: r['status'] == 'returned'
                                ? Colors.green
                                : r['status'] == 'cancelled'
                                ? Colors.red
                                : Colors.orange,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
    );
  }
}

//////////////////////////// ADMIN RENTALS //////////////////////////////
class AdminRentalsScreen extends StatefulWidget {
  @override
  _AdminRentalsScreenState createState() => _AdminRentalsScreenState();
}

class _AdminRentalsScreenState extends State<AdminRentalsScreen> {
  List rentals = [];
  String filter = "all";

  ////////////////////////////////// FETCH //////////////////////////////////
  Future<void> fetchRentals() async {
    var res = await http.get(Uri.parse("$baseUrl/rentals"));

    if (res.statusCode == 200) {
      var all = jsonDecode(res.body);

      if (filter == "all") {
        rentals = all;
      } else {
        rentals = all.where((r) => r['status'] == filter).toList();
      }

      setState(() {});
    }
  }

  ////////////////////////////////// RETURN //////////////////////////////////
  Future<void> returnCar(int id) async {
    await http.put(Uri.parse("$baseUrl/rentals/$id/return"));
    fetchRentals();

    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text("Marked as returned")));
  }

  ////////////////////////////////// CANCEL //////////////////////////////////
  Future<void> cancelBooking(int id) async {
    await http.delete(Uri.parse("$baseUrl/rentals/$id/cancel"));
    fetchRentals();

    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text("Booking cancelled")));
  }

  ////////////////////////////////// STATUS COLOR //////////////////////////////////
  Color getStatusColor(String status) {
    if (status == 'returned') return Colors.green;
    if (status == 'cancelled') return Colors.red;
    return Colors.orange;
  }

  ////////////////////////////////// INIT //////////////////////////////////
  @override
  void initState() {
    super.initState();
    fetchRentals();
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("📅 Manage Rentals")),

      ////////////////////////////////// FILTER //////////////////////////////////
      body: Column(
        children: [
          SizedBox(height: 10),

          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              filterButton("All", "all"),
              filterButton("Active", "rented"),
              filterButton("Returned", "returned"),
              filterButton("Cancelled", "cancelled"),
            ],
          ),

          SizedBox(height: 10),

          ////////////////////////////////// LIST //////////////////////////////////
          Expanded(
            child: rentals.isEmpty
                ? Center(child: Text("No rentals found"))
                : ListView.builder(
                    itemCount: rentals.length,
                    itemBuilder: (_, i) {
                      var r = rentals[i];

                      return Card(
                        margin: EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(15),
                        ),
                        elevation: 3,
                        child: ListTile(
                          ////////////////////////////////// TITLE //////////////////////////////////
                          title: Text(
                            "${r['user']?['name'] ?? 'User'} → ${r['car']?['car_name'] ?? 'Car'}",
                            style: TextStyle(fontWeight: FontWeight.bold),
                          ),

                          ////////////////////////////////// DETAILS //////////////////////////////////
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              SizedBox(height: 5),
                              Text(
                                "📅 ${r['rent_date']} → ${r['return_date']}",
                              ),
                              SizedBox(height: 4),
                              Text(
                                "Status: ${r['status']}",
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: getStatusColor(r['status']),
                                ),
                              ),
                            ],
                          ),

                          ////////////////////////////////// ACTIONS //////////////////////////////////
                          trailing: r['status'] == 'rented'
                              ? Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    IconButton(
                                      icon: Icon(
                                        Icons.undo,
                                        color: Colors.green,
                                      ),
                                      onPressed: () => returnCar(r['id']),
                                    ),
                                    IconButton(
                                      icon: Icon(
                                        Icons.cancel,
                                        color: Colors.red,
                                      ),
                                      onPressed: () => cancelBooking(r['id']),
                                    ),
                                  ],
                                )
                              : null,
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  ////////////////////////////////// FILTER BUTTON //////////////////////////////////
  Widget filterButton(String text, String value) {
    return ElevatedButton(
      style: ElevatedButton.styleFrom(
        backgroundColor: filter == value ? Colors.indigo : Colors.grey.shade400,
      ),
      onPressed: () {
        filter = value;
        fetchRentals();
      },
      child: Text(text),
    );
  }
}

//////////////////////////// ADMIN STATS //////////////////////////////
class AdminStatsScreen extends StatefulWidget {
  @override
  _AdminStatsScreenState createState() => _AdminStatsScreenState();
}

class _AdminStatsScreenState extends State<AdminStatsScreen> {
  int users = 0;
  int cars = 0;
  int rentals = 0;
  int revenue = 0;

  ////////////////////////////////// FETCH //////////////////////////////////
  Future<void> fetchStats() async {
    var res = await http.get(Uri.parse("$baseUrl/admin/stats"));

    if (res.statusCode == 200) {
      var data = jsonDecode(res.body);

      users = data['total_users'];
      cars = data['total_cars'];
      rentals = data['active_rentals'];
      revenue = data['revenue'];

      setState(() {});
    }
  }

  ////////////////////////////////// INIT //////////////////////////////////
  @override
  void initState() {
    super.initState();
    fetchStats();
  }

  ////////////////////////////////// CARD //////////////////////////////////
  Widget statCard(String title, String value, Color color, IconData icon) {
    return Container(
      width: 160,
      height: 130,
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, size: 35, color: Colors.white),
          SizedBox(height: 10),
          Text(value, style: TextStyle(color: Colors.white, fontSize: 22)),
          SizedBox(height: 5),
          Text(title, style: TextStyle(color: Colors.white70)),
        ],
      ),
    );
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("📊 Stats Dashboard")),

      body: Center(
        child: Wrap(
          spacing: 20,
          runSpacing: 20,
          children: [
            statCard("Users", "$users", Colors.blue, Icons.people),
            statCard("Cars", "$cars", Colors.green, Icons.directions_car),
            statCard("Active", "$rentals", Colors.orange, Icons.book),
            statCard("Revenue", "PKR $revenue", Colors.purple, Icons.money),
          ],
        ),
      ),
    );
  }
}

//////////////////////////// CAR LIST(User) //////////////////////////////
class CarListScreen extends StatefulWidget {
  final Map user;
  CarListScreen({required this.user});

  @override
  _CarListScreenState createState() => _CarListScreenState();
}

class _CarListScreenState extends State<CarListScreen> {
  List cars = [];

  Future<void> fetchCars() async {
    var res = await http.get(Uri.parse("$baseUrl/cars"));
    cars = jsonDecode(res.body);
    setState(() {});
  }

  @override
  void initState() {
    super.initState();
    fetchCars();
  }

  Future<void> rentCar(int id) async {
    await http.post(
      Uri.parse("$baseUrl/rentals"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({
        "user_id": widget.user['id'],
        "car_id": id,
        "rent_date": "2026-04-10",
        "return_date": "2026-04-11",
      }),
    );

    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text("Car Rented")));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text("Cars"),
        actions: [
          IconButton(
            icon: Icon(Icons.dark_mode),
            onPressed: () => themeController.toggleTheme(),
          ),
          PopupMenuButton<String>(
            onSelected: (v) {
              if (v == "profile") {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) => ProfileScreen(user: widget.user),
                  ),
                );
              }
              if (v == "rentals") {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (_) =>
                        MyRentalsScreen(user: widget.user, cars: cars),
                  ),
                );
              }
              if (v == "logout") {
                Navigator.pushAndRemoveUntil(
                  context,
                  MaterialPageRoute(builder: (_) => LoginScreen()),
                  (r) => false,
                );
              }
            },
            itemBuilder: (_) => [
              PopupMenuItem(value: "profile", child: Text("Profile")),
              PopupMenuItem(value: "rentals", child: Text("My Rentals")),
              PopupMenuItem(value: "logout", child: Text("Logout")),
            ],
          ),
        ],
      ),
      body: ListView.builder(
        itemCount: cars.length,
        itemBuilder: (_, i) {
          var c = cars[i];
          return Card(
            margin: EdgeInsets.all(10),
            child: ListTile(
              title: Text(c['car_name']),
              subtitle: Text("PKR ${c['price_per_day']}"),
              trailing: ElevatedButton(
                onPressed: () => rentCar(c['id']),
                child: Text("Rent"),
              ),
            ),
          );
        },
      ),
    );
  }
}

//////////////////////////// PROFILE (PREMIUM) //////////////////////////////
class ProfileScreen extends StatefulWidget {
  final Map user;
  ProfileScreen({required this.user});

  @override
  _ProfileScreenState createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  int total = 0;
  String username = "";

  @override
  void initState() {
    super.initState();
    username = widget.user['username'] ?? "";
    fetchSpending();
  }

  Future<void> fetchSpending() async {
    var res = await http.get(
      Uri.parse("$baseUrl/spending/${widget.user['id']}"),
    );
    var data = jsonDecode(res.body);
    total = data['total_spending'];
    setState(() {});
  }

  Future<void> updateUsername(String newUsername) async {
    await http.put(
      Uri.parse("$baseUrl/user/${widget.user['id']}"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({"username": newUsername}),
    );

    setState(() => username = newUsername);
  }

  void showEditDialog() {
    TextEditingController c = TextEditingController(text: username);

    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text("Edit Username"),
        content: TextField(controller: c),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text("Cancel"),
          ),
          ElevatedButton(
            onPressed: () {
              updateUsername(c.text);
              Navigator.pop(context);
            },
            child: Text("Save"),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    bool dark = Theme.of(context).brightness == Brightness.dark;

    return Scaffold(
      body: Stack(
        children: [
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: dark
                    ? [Colors.black, Colors.grey.shade900]
                    : [Colors.indigo, Colors.purple],
              ),
            ),
          ),
          SafeArea(
            child: Column(
              children: [
                IconButton(
                  icon: Icon(Icons.arrow_back, color: Colors.white),
                  onPressed: () => Navigator.pop(context),
                ),
                Expanded(
                  child: Container(
                    margin: EdgeInsets.all(20),
                    padding: EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: dark ? Colors.grey.shade900 : Colors.white,
                      borderRadius: BorderRadius.circular(25),
                    ),
                    child: Column(
                      children: [
                        CircleAvatar(
                          radius: 45,
                          child: Icon(Icons.person, size: 40),
                        ),
                        SizedBox(height: 10),
                        Text(
                          widget.user['name'],
                          style: TextStyle(fontSize: 22),
                        ),
                        Text(widget.user['email']),
                        SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text("@$username"),
                            IconButton(
                              onPressed: showEditDialog,
                              icon: Icon(Icons.edit),
                            ),
                          ],
                        ),
                        SizedBox(height: 20),
                        Container(
                          padding: EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: Colors.indigo,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Column(
                            children: [
                              Text(
                                "Total Spending",
                                style: TextStyle(color: Colors.white70),
                              ),
                              Text(
                                "PKR $total",
                                style: TextStyle(
                                  color: Colors.white,
                                  fontSize: 24,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

//////////////////////////// USER RENTALS (UPGRADED) //////////////////////////////
class MyRentalsScreen extends StatefulWidget {
  final Map user;
  final List cars;

  MyRentalsScreen({required this.user, required this.cars});

  @override
  _MyRentalsScreenState createState() => _MyRentalsScreenState();
}

class _MyRentalsScreenState extends State<MyRentalsScreen> {
  List rentals = [];

  ////////////////////////////////// GET CAR NAME //////////////////////////////////
  String getCarName(int id) {
    var car = widget.cars.firstWhere(
      (c) => c['id'] == id,
      orElse: () => {'car_name': 'Unknown'},
    );
    return car['car_name'];
  }

  ////////////////////////////////// FETCH //////////////////////////////////
  Future<void> fetchRentals() async {
    var res = await http.get(Uri.parse("$baseUrl/rentals"));
    var all = jsonDecode(res.body);

    rentals = all.where((r) => r['user_id'] == widget.user['id']).toList();

    setState(() {});
  }

  ////////////////////////////////// RETURN //////////////////////////////////
  Future<void> returnCar(int id) async {
    await http.put(Uri.parse("$baseUrl/rentals/$id/return"));
    fetchRentals();

    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text("Car Returned")));
  }

  ////////////////////////////////// CANCEL //////////////////////////////////
  Future<void> cancelBooking(int id) async {
    await http.delete(Uri.parse("$baseUrl/rentals/$id/cancel"));
    fetchRentals();

    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text("Booking Cancelled")));
  }

  ////////////////////////////////// STATUS COLOR //////////////////////////////////
  Color getStatusColor(String status) {
    if (status == 'returned') return Colors.green;
    if (status == 'cancelled') return Colors.red;
    return Colors.orange;
  }

  ////////////////////////////////// INIT //////////////////////////////////
  @override
  void initState() {
    super.initState();
    fetchRentals();
  }

  ////////////////////////////////// UI //////////////////////////////////
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("My Rentals")),

      body: rentals.isEmpty
          ? Center(child: Text("No rentals yet 🚗"))
          : ListView.builder(
              itemCount: rentals.length,
              itemBuilder: (_, i) {
                var r = rentals[i];

                return Card(
                  margin: EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(15),
                  ),
                  elevation: 3,
                  child: ListTile(
                    ////////////////////////////////// TITLE //////////////////////////////////
                    title: Text(
                      getCarName(r['car_id']),
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),

                    ////////////////////////////////// DETAILS //////////////////////////////////
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SizedBox(height: 5),
                        Text("📅 ${r['rent_date']} → ${r['return_date']}"),
                        SizedBox(height: 4),
                        Text(
                          "Status: ${r['status']}",
                          style: TextStyle(
                            fontWeight: FontWeight.bold,
                            color: getStatusColor(r['status']),
                          ),
                        ),
                      ],
                    ),

                    ////////////////////////////////// ACTIONS //////////////////////////////////
                    trailing: r['status'] == 'rented'
                        ? Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              IconButton(
                                icon: Icon(Icons.undo, color: Colors.green),
                                onPressed: () => returnCar(r['id']),
                              ),
                              IconButton(
                                icon: Icon(Icons.cancel, color: Colors.red),
                                onPressed: () => cancelBooking(r['id']),
                              ),
                            ],
                          )
                        : null,
                  ),
                );
              },
            ),
    );
  }
}
