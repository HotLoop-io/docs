---
title: "Transmitter API: every input and method"
description: "Look up every input, output and method of the HotLoop Transmitter publisher function block."
---

Everything is in the `HLTX` namespace, and the block is `HLTX.FB_HLTX_Publisher`.

## Inputs: configure the publisher

| Input | Type | Default | Meaning |
|---|---|---|---|
| `bEnable` | BOOL | FALSE | TRUE opens the socket and starts publishing. FALSE closes it and returns the block to `Disabled`, which also clears a `ConfigError` |
| `sDestination` | STRING(15) | `127.0.0.1` | dotted IPv4 address: a unicast host, or a multicast group from 224.0.0.0 to 239.255.255.255 |
| `uiPort` | UINT | 4840 | destination UDP port. 4840 is the one OPC UA registers |
| `sLocalAddress` | STRING(15) | empty | multicast only: the address of the interface to send from. Empty lets the OS choose |
| `usiMulticastTTL` | USINT | 1 | multicast time to live |
| `uiPublisherId` | UINT | 1 | PublisherId, sent as UInt16 |
| `uiWriterGroupId` | UINT | 1 | WriterGroupId |
| `uiDataSetWriterId` | UINT | 1 | DataSetWriterId |
| `tPublishingInterval` | TIME | T#100MS | time between messages. Minimum T#1MS. The block can only send on a cycle, so the real rate is the interval rounded up to a whole number of cycles of the task that calls it |
| `eEncoding` | `E_HLTX_Encoding` | `Variant` | `Variant` or `RawData`. Change it while disabled |
| `udiGroupVersion` | UDINT | 1 | GroupVersion in the group header |
| `udiConfigMajor`, `udiConfigMinor` | UDINT | 1, 0 | DataSet ConfigurationVersion. Bump the major whenever the field list changes |
| `bTimestamp` | BOOL | TRUE | stamp every message with the PLC clock, in the NetworkMessage and the DataSetMessage (to the millisecond, see `WIRE-FORMAT.md`). FALSE sends the 1.0.0 bytes, 17 bytes shorter |
| `bDeltaFrames` | BOOL | FALSE | Variant encoding only. Send a Data Delta Frame (only the fields that changed, each with its index) between key frames, and a KeepAlive when nothing changed. FALSE sends a full key frame every time, which every subscriber reads. A subscriber that discards delta frames shows a change at the next key frame |
| `uiKeyFrameEvery` | UINT | 10 | with `bDeltaFrames`: a full key frame every this many messages, so a subscriber that joined late has the whole picture within that |
| `bHighResTimestamp` | BOOL | TRUE | stamp with the clock's millisecond time when the runtime has it. FALSE stamps whole seconds, as 1.1.0 did |
| `tRetry` | TIME | T#2S | how long to wait before reopening the socket after ten sends in a row failed |

## Outputs: read the block's state and counters

| Output | Type | Meaning |
|---|---|---|
| `eState` | `E_HLTX_State` | `Disabled`, `Running`, `Backoff` (waiting to reopen the socket) or `ConfigError` (see `eError`; nothing is sent) |
| `eError` | `E_HLTX_Error` | `None`, `NoFields`, `BadInterval`, `BadAddress`, `SocketCreate`, `SocketOption`, `TooBig`, `BadField` |
| `bActive` | BOOL | TRUE while messages are going out |
| `udiSent` | UDINT | messages handed to the network |
| `udiSendErrors` | UDINT | sends the OS refused or cut short |
| `udiSkipped` | UDINT | publish slots missed because the task ran late |
| `uiMessageSize` | UINT | bytes in the last message |
| `diLastSocketResult` | UDINT | the last runtime error code from a socket call, 0 is fine |
| `diLastClockResult` | UDINT | the last result of reading the PLC clock for a timestamp, 0 is fine. When it is not 0 the message goes out unstamped |
| `bDeltaActive` | BOOL | TRUE while delta frames are in use: `bDeltaFrames` is on, the DataSet is Variant and the fields fit the 4096 byte copy of previous values |
| `udiDeltaSent`, `udiKeepAliveSent` | UDINT | Data Delta Frames and KeepAlive messages sent |
| `bStampHighRes` | BOOL | TRUE when the last message's timestamp carried the clock's millisecond time, FALSE when it fell back to whole seconds or went out unstamped |
| `udiLastCallUs`, `udiMaxCallUs` | UDINT | microseconds spent in the last call of the block, and the longest since enable or `Clear()` |
| `udiMaxEncodeUs`, `udiMaxSendUs` | UDINT | the longest time spent building one message, and in the send call itself, since enable or `Clear()` |

## Methods: add the fields you publish

Add fields once, before the first call, in the order a receiver should read them. Each returns TRUE when the field
was accepted. Up to 128 fields.

| Method | Adds |
|---|---|
| `AddBool(pValue)`, `AddSInt`, `AddUSInt`, `AddInt`, `AddUInt`, `AddDInt`, `AddUDInt`, `AddLInt`, `AddULInt`, `AddReal`, `AddLReal`, `AddTime` | one scalar. `pValue` is `ADR(variable)` |
| `AddString(pValue, uiMaxLen)` | one STRING. `uiMaxLen` is the N in `STRING(N)` |
| `AddWString(pValue, uiMaxLen)` | one WSTRING, sent as UTF-8. `uiMaxLen` is the N in `WSTRING(N)` |
| `AddDataSet(uiWriterId, udiConfigMajor)` | starts another DataSet in the same NetworkMessage: the fields added after it belong to it. Each publishing interval one NetworkMessage then carries one DataSetMessage per DataSet, so several writers share a datagram. Up to 8 DataSets; delta frames are off when there is more than one |
| `SetStatus(pStatus)` | gives the field added last a status. `pStatus` is `ADR` of a UDINT holding an OPC UA StatusCode. While it is not 0 the field goes out as that StatusCode in place of its value (Variant encoding), and a receiver reads it as bad quality. 0 sends the value. RawData has no status, so a RawData publisher keeps sending the value |
| `AddArray(pFirst, eType, uiCount)` | an array of `uiCount` elements of any type but STRING and WSTRING. `pFirst` is `ADR(array[first])` |
| `AddField(pData, eType, uiCount, uiMaxLen)` | the general form the others call |
| `Clear()` | forgets the field list and the maximum call time |

The block keeps the addresses you give it, so after an online change that moves variables, call `Clear()` and add
the fields again. WORD, DWORD and LWORD go in as UINT, UDINT and ULINT through the same-sized method.

## Call it once per cycle from one task

Call the instance once per cycle from one task. Do not call one instance from two tasks. Several publishers in
one program are fine and each owns its own socket; give each its own writer group and dataset writer id.

## FB_HLTX_TaskInfo: read the scan times of a task

One block reads the runtime's own task statistics into plain variables. They are the numbers the CODESYS task monitor shows. A task's scan time then reaches HotLoop, EmberCORE and any OPC UA client as a variable of your program. Name the instance `HLTX_Task<name>`. HotLoop reads it like any variable. HotLoop for CODESYS keeps every `HLTX_Task` variable with no change to its profile. EmberCORE lists the task under that runtime's scan times.

```iecst
GVL_Scan.HLTX_TaskMain : HLTX.FB_HLTX_TaskInfo;   // export it in the Symbol Configuration

// at the end of the program that runs in the task
GVL_Scan.HLTX_TaskMain();
```

| Output | Meaning |
|---|---|
| `sTaskName` | the name of the task the block runs in |
| `udiIntervalUs` | the task's cycle time setting, microseconds (0 for a freewheeling or event task) |
| `udiCycleUs` | how long the previous cycle's program took, microseconds |
| `udiAvgUs` | average cycle time since the runtime last reset its statistics |
| `udiMaxUs` | longest cycle time since then |
| `udiMinUs` | shortest cycle time since then |
| `diJitterUs` | the runtime's jitter for the task now, microseconds, negative when a cycle started early |
| `diJitterMinUs`, `diJitterMaxUs` | smallest and largest jitter since then |
| `udiCycleCount` | cycles the task has run |
| `bValid` | TRUE once the block has read the task |
| `udiResult` | the runtime's own result of the last read, 0 is fine |

### Call one instance per task

Call one instance per task, once per cycle, at the end of a program that runs in that task. Then `udiCycleUs` is the cycle that just finished. It reads counters and writes nothing to the runtime. Give each task its own instance. An instance called from two tasks reports whichever called it last.
