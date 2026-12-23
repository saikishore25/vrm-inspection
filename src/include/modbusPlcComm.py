#!/usr/bin/env python3
"""
 * @file modbusPlcComm.py
 * @author Sanyam Bhawsar
 * @brief The ModbusPLC class is a wrapper for the pymodbus library, providing methods to connect to the PLC,
          read and write registers, and read and write bits.
 * @version 1.0.0
 * @date 2024-05-23
 * 
 * @copyright Copyright (c) 2024
"""
import threading
import time
from pymodbus.client import ModbusTcpClient
from pymodbus.exceptions import ConnectionException

class ModbusClient:
    def __init__(self, ipAddress, port=502):
        """
        Initialize ModbusClient instance.

        Args:
            ipAddress (str): IP address of the Modbus TCP server (PLC).
            port (int): Port number of the Modbus TCP server (default is 502).
        """
        self.ipAddress = ipAddress
        self.port = port
        self.client = None
        self.mutex = threading.Lock()
        self.connect()

    def connect(self):
        """
        Connect to the Modbus TCP server (PLC).
        """
        try:
            self.client = ModbusTcpClient(self.ipAddress, self.port)
            connection = self.client.connect()
            if connection:
                print("Connected to PLC")
            else:
                print("Failed to connect to PLC")
                self.client = None
        except ConnectionException as e:
            print(f"Connection exception: {e}")
            self.client = None

    def readHoldingRegister(self, address):
        """
        Read a single holding register from the PLC.

        Args:
            address (int): Address of the holding register to read.

        Returns:
            int: Value read from the holding register.
        """
        with self.mutex:
            try:
                result = self.client.read_holding_registers(address, 1)
                if result.isError():
                    # print(f"Error reading holding register: {result}")
                    pass
                else:
                    # print(f"Holding register at address {address}: {result.registers[0]}")
                    return result.registers[0]
            except Exception as e:
                print(f"Exception: {e}")

    def writeHoldingRegister(self, address, value,start=0 , data_type=2,compare = 10000,prient_ = True):
        """
        Write a value to a single holding register in the PLC.

        Args:
            address (int): Address of the holding register to write.
            value (int): Value to write to the holding register.
        """
        with self.mutex:
            try:
                result = self.client.write_register(address, value)
                if result.isError():
                    print(f"Error writing to holding register: {result}")
                else:
                    print(f"Wrote {value} to holding register at address {address}")
            except Exception as e:
                print(f"Exception: {e}")

    def readCoil(self, address):
        """
        Read a single coil (bit) from the PLC.

        Args:
            address (int): Address of the coil to read.

        Returns:
            bool: Value of the coil (True for ON, False for OFF).
        """
        with self.mutex:
            try:
                result = self.client.read_coils(address, 1)
                if result.isError():
                    # print(f"Error reading coil: {result}")
                    pass
                else:
                    # print(f"Coil at address {address}: {result.bits[0]}")
                    pass
                    return result.bits[0]
            except Exception as e:
                print(f"Exception: {e}")

    def writeCoil(self, address, value):
        """
        Write a value to a single coil (bit) in the PLC.

        Args:
            address (int): Address of the coil to write.
            value (bool): Value to write to the coil (True for ON, False for OFF).
        """
        with self.mutex:
            try:
                result = self.client.write_coils(address, value)
                if result.isError():
                    # print(f"Error writing to coil: {result}")
                    pass
                else:
                    # print(f"Wrote {value} to coil at address {address}")
                    pass
            except Exception as e:
                print(f"Exception: {e}")

    def toggleCoil(self, address, duration, interval=1.0):
        """
        Toggle a coil (bit) at regular intervals in a separate thread.

        Args:
            address (int): Address of the coil to toggle.
            duration (float): Interval in seconds between each toggle.
        """
        def threadedToggle():
            curr_time = time.time()
            while True:
                # with self.mutex:
                    # Read the current state
                currentState = self.readCoil(address)
                # print("current_state",currentState)
                # Toggle the state
                newState = not currentState

                self.writeCoil(address, newState)
                end_time = time.time()
                # Wait for the specified duration
                if end_time - curr_time > duration:
                    break
                time.sleep(interval)

        thread = threading.Thread(target=threadedToggle)
        thread.daemon = False
        thread.start()

if __name__ == "__main__":
    
    
    plcIp = "192.168.3.250"
    import time 
    modbusClient = ModbusClient(plcIp)
    reg = 585
    bit = 5
    # while True:
    #     value = modbusClient.readHoldingRegister(reg)
    #     print(value)
    #     time.sleep(2)
    value = modbusClient.readHoldingRegister(reg)
    # write_value = value & ~(1 << 5)
    write_value = value | (1 << bit)
    modbusClient.writeHoldingRegister(reg,write_value)

    # # # Example: Read holding register at address 1
    # while True:
    #     reg = int(input("enter the register :"))
    #     print(modbusClient.readHoldingRegister(reg))
    #     if int(input("for write 1 read 0 :")) == 1:
    #         value = int(input("enter the value to write :"))
    #         print(modbusClient.readHoldingRegister(reg))


    # # # Example: Write value 123 to holding register at address 1
    # modbusClient.writeHoldingRegister(reg, 500)
    # reg =67
    # # # Example: Read holding register at address 1
    # print(modbusClient.readHoldingRegister(reg))

    # # # Example: Write value 123 to holding register at address 1
    # modbusClient.writeHoldingRegister(reg, 500)
    # reg =68
    # # # Example: Read holding register at address 1
    # print(modbusClient.readHoldingRegister(reg))

    # # # Example: Write value 123 to holding register at address 1
    # modbusClient.writeHoldingRegister(reg, 700)
    # reg =69
    # # # Example: Read holding register at address 1
    # print(modbusClient.readHoldingRegister(reg))

    # # # Example: Write value 123 to holding register at address 1
    # modbusClient.writeHoldingRegister(reg, 700)
    # reg =70
    # # # Example: Read holding register at address 1
    # print(modbusClient.readHoldingRegister(reg))

    # # # Example: Write value 123 to holding register at address 1
    # modbusClient.writeHoldingRegister(reg, 700)

    # # modbusClient.readHoldingRegister(100)
    # # # # Example: Read coil at address 0

    # # # # Example: Write value True to coil at address 0
    # # modbusClient.writeCoil(0x0F, False)
    # # modbusClient.readCoil(0x0F)

    # # # # Example: Toggle coil at address 0 every 2 seconds
    # # modbusClient.toggleCoil(0x0F, 2)

