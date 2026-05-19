let mysql = require('mysql');
let con = mysql.createConnection({
  host: 'apps.raisrahardi.my.id',
  user: 'raisraha_digiuser',
  password: '*XangrBT,b?o28xI',
  database: 'raisraha_digistudioDB',
});

con.connect(function(err) {
  if (err) throw err;
  console.log("Connected!");
  con.query("CREATE DATABASE mydb", function (err, result) {
    if (err) throw err;
    console.log("Database created");
  });
});