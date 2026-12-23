#!/usr/bin/env python3
"""
PLC CLI Interactive Tool
Author: Umang G. Patel (u.patel@eternalrobotics.com)
Version: 1.1.0
"""
import time
import json
import threading
import cmd
from pymodbus.client import ModbusTcpClient

PLC_CONFIG_PATH = "config.json"


class PLCHandler:
    def __init__(self, config, simulation_mode=False, simulation_path=""):
        self.config = config
        self.simulation_mode = simulation_mode
        self.client = ModbusTcpClient(
            self._getAddress("ip"), port=self._getAddress("port")
        )
        self.running = True
        self.status = {}
        self.status_val = {}
        if self.simulation_mode:
            self.simulation_data = json.load(open(simulation_path, "r"))
        self.write_requests = {}
        self.last_plc_status_time = time.time()
        self.alarm_comments = self._addresses.get("alarm_comments", {})
        self.alarm_status = {}
        self.status["plc_status"] = False
        print(f"[PLC] Simulation mode: {self.simulation_mode}")
        if self.connect():
            print("[PLC] Connected to PLC")
            self.initialise()
            self.readRegisters()
            self.thread = threading.Thread(target=self.start)
            self.thread.daemon = True
            self.thread.start()

    def _loadAddresses(self):
        try:
            with open(self.config, "r") as f:
                self._addresses = json.load(f)
        except FileNotFoundError:
            print(f"Error: Configuration file '{self.config}' not found.")
            exit(1)
        except json.JSONDecodeError:
            print(f"Error: Could not decode JSON from '{self.config}'.")
            exit(1)

    def _getAddress(self, address_name):
        if not hasattr(self, "_addresses"):
            self._loadAddresses()
        if address_name not in self._addresses:
            print(f"[PLC] Error: '{address_name}' not found in config.")
            return None
        return self._addresses.get(address_name)

    def connect(self):
        if self.simulation_mode:
            return True
        for _ in range(1000):
            print("[PLC] Attempting to connect to PLC...")
            try:
                if self.client.connect():
                    return True
                time.sleep(0.1)
            except Exception as e:
                print(f"[PLC] Connection error: {e}")
        return False

    def initialise(self):
        for address in self._addresses.get("init", {}).keys():
            if address not in self._addresses.get("write", {}):
                print(f"[PLC] Warning: Init address '{address}' not in write config.")
                continue
            if self.simulation_mode:
                print(
                    f"[SIM] Initialising '{address}' to {self._addresses['init'][address]}"
                )
            else:
                self.client.write_register(
                    self._addresses["write"][address],
                    self._addresses["init"][address],
                )
    def alarmSentCallback(self):
        self.status["alarm_status"] = False
        self.status["alarm_comment"] = {}

    def readRegisters(self):
        """Read sections from PLC or simulation."""
        if not self.simulation_mode and self.client:
            self.status["plc_status"] = self.client.connect()
            alarm_status = self.client.read_holding_registers(
                self._addresses["alarm_status"], 1
            ).registers[0]
            if alarm_status != 0 and str(alarm_status) not in self.alarm_status:
                self.alarm_status.clear()
                self.status["alarm_status"] = True
                self.status["alarm_comment"] = self.alarm_comments.get(
                    str(alarm_status), {"cause": [], "remedy": []}
                )
                self.alarm_status[str(alarm_status)] = True
            else:
                self.alarm_status.clear()
                self.status["alarm_status"] = False
                self.status["alarm_comment"] = {}
        else:
            self.status["plc_status"] = True

        read_cfg = self._addresses.get("read", {})
        for section, items in read_cfg.items():
            if section not in self.status:
                self.status[section] = {}
                self.status_val[section] = {}
            for name, addr in items.items():
                try:
                    if self.simulation_mode:
                        resp = self.simulation_data.get(section, {}).get(name, 0)
                    else:
                        resp = self.client.read_holding_registers(addr, 1).registers[0]
                    val = bool(resp)
                except Exception as e:
                    print(f"[PLC] Read failed: {e}, section: {section}, name: {name}")
                    val = "ERR"
                self.status_val[section][name] = resp
                self.status[section][name] = val

    def getStatus(self):
        return self.status, self.status_val

    def start(self):
        while self.running and self.client.connect():
            try:
                self.readRegisters()
                if not self.simulation_mode:
                    self.client.write_register(self._addresses["vision_heart_beat"], 1)

                for address in list(self.write_requests.keys()):
                    reg_name = address
                    if address not in self._addresses["write"]:
                        print(
                            f"[PLC] Warning: Write address '{address}' not in config."
                        )
                        continue
                    if self.simulation_mode:
                        print(
                            f"[SIM] Writing '{reg_name}' = {self.write_requests[address]}"
                        )
                    else:
                        self.client.write_register(
                            self._addresses["write"][address],
                            self.write_requests[address],
                        )
                    del self.write_requests[address]

                if "reset" in self.write_requests:
                    self.initialise()
                    del self.write_requests["reset"]
            except Exception as ex:
                print(f"[PLC] Unexpected Error: {ex}")
                break
            self.status["plc_status"] = False

    def stop(self):
        self.running = False

    def writeToPLC(self, request_name, value, wait_for_response=True):
        if self.simulation_mode:
            print(f"[SIM] Writing '{request_name}' = {value}")
            return
        self.write_requests[request_name] = value
        if wait_for_response:
            while request_name in self.write_requests:
                time.sleep(0.1)
