<?php
echo extension_loaded('pdo_sqlsrv') ? 'OK pdo_sqlsrv cargado' : 'FALTA pdo_sqlsrv';
echo "\n";
print_r(PDO::getAvailableDrivers());
