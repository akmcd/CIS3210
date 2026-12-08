/* Flashcards: { topic, front, back }. Inline `code` and **bold** are rendered. Kept short: the essentials only. */
window.FLASHCARDS = [
  /* rdt3.0 */
  { topic: 'rdt3', front: 'What rdt3.0 adds', back: 'A **timer**: start it on every send (including retransmissions), stop it on the correct ACK, retransmit on timeout. Everything else is rdt2.2.' },
  { topic: 'rdt3', front: 'rdt3.0: when does the sender do nothing (Λ)?', back: 'A corrupted or wrong-numbered ACK in a "wait for ACK" state (the timer handles it). Any packet arriving in a "wait for call" state (nothing is outstanding).' },
  { topic: 'rdt3', front: 'Stop-and-wait utilization', back: '`U = (L/R) / (RTT + L/R)`. L = 8,000 bits, R = 1 Gbps, RTT = 30 ms → U ≈ 0.00027.' },

  /* Pipelining */
  { topic: 'pipeline', front: 'Pipelined utilization', back: '`U = N·(L/R) / (RTT + L/R)`, capped at 1. Fill the pipe: N ≥ (RTT + L/R) / (L/R).' },
  { topic: 'pipeline', front: 'What pipelining needs', back: 'A unique sequence number per unACKed packet (k bits → 0 to 2ᵏ − 1), sender buffers, and sometimes receiver buffers.' },

  /* GBN */
  { topic: 'gbn', front: 'Go-Back-N', back: '**Cumulative** ACK(n) = everything ≤ n. **One timer** for the oldest unACKed. Timeout → resend it and all later unACKed. Window N ≤ 2ᵏ − 1.' },
  { topic: 'gbn', front: 'GBN receiver', back: 'Tracks only rcv_base. In order: deliver and ACK. Out of order: discard and re-ACK the last in-order packet.' },
  { topic: 'gbn', front: 'GBN sender window', back: '[0, send_base − 1] ACKed · [send_base, nextseqnum − 1] in flight · [nextseqnum, send_base + N − 1] usable · beyond: not usable.' },

  /* SR */
  { topic: 'sr', front: 'Selective Repeat', back: '**Individual** ACKs, a **timer per packet**, resend **only** the lost packet. Receiver buffers out-of-order packets.' },
  { topic: 'sr', front: 'SR receiver rules', back: 'In [rcv_base, rcv_base + N − 1]: ACK, buffer, deliver a run from rcv_base. In [rcv_base − N, rcv_base − 1]: **re-ACK**. Otherwise: ignore.' },
  { topic: 'sr', front: 'SR window limit', back: 'N ≤ half the sequence space (2ᵏ⁻¹). Otherwise, if all ACKs are lost, an old retransmission lands in the receiver\'s new window and is accepted as new.' },

  /* TCP connection */
  { topic: 'tcpconn', front: 'TCP connection', back: 'Handshake first; state only at the two hosts; full-duplex; point-to-point. Three-way handshake: SYN, SYNACK, ACK (the third may carry data).' },
  { topic: 'tcpconn', front: 'MSS', back: 'Max application data per segment, header not included. 1,500 (MTU) − 20 (IP) − 20 (TCP) = 1,460 bytes.' },
  { topic: 'tcpconn', front: 'TCP header', back: '20 bytes without options. Ports 16 bits · seq and ACK 32 bits · header length in 32-bit words · receive window 16 bits · flags: A (ACK valid), RST/SYN/FIN (connections), C/E (congestion).' },

  /* Seq / ACK */
  { topic: 'tcpseq', front: 'TCP sequence vs ACK number', back: 'Seq = number of the segment\'s **first byte**. ACK = **next byte expected** (cumulative). Bytes 0–535 received → ACK 536.' },
  { topic: 'tcpseq', front: 'Telnet echo example', back: 'A → B: Seq=42, ACK=79, \'C\'. B → A: Seq=79, ACK=43, \'C\'. A → B: Seq=43, ACK=80.' },

  /* RTT */
  { topic: 'tcprtt', front: 'RTT estimation', back: '`Est = 0.875·Est + 0.125·Sample` · `Dev = 0.75·Dev + 0.25·|Sample − Est|` · `Timeout = Est + 4·Dev`. No samples from retransmitted segments.' },
  { topic: 'tcprtt', front: 'Timeout too short / too long', back: 'Too short: premature timeouts, needless retransmissions. Too long: slow reaction to real loss.' },

  /* TCP retransmission */
  { topic: 'tcprdt', front: 'TCP sender events', back: 'Data from app: send, start timer if none running. Timeout: resend the **oldest unACKed** segment only, restart timer. ACK > SendBase: update SendBase, restart timer if data still unACKed.' },
  { topic: 'tcprdt', front: 'TCP receiver ACKs', back: 'In order, nothing pending: delay up to 500 ms. In order, one pending: one cumulative ACK now. Gap: duplicate ACK now. Fills gap: ACK now.' },
  { topic: 'tcprdt', front: 'Fast retransmit', back: '**3 duplicate ACKs** (4 ACKs for the same byte) → resend that segment immediately, before the timeout.' },
  { topic: 'tcprdt', front: 'TCP: GBN or SR?', back: 'Both. Cumulative ACKs like GBN; resends one segment like SR.' },

  /* Flow control */
  { topic: 'flow', front: 'Flow control', back: 'Keeps the sender from overflowing the **receiver\'s** buffer. (Congestion control protects the **network**.)' },
  { topic: 'flow', front: 'rwnd', back: '`rwnd = RcvBuffer − (LastByteRcvd − LastByteRead)`. Sender keeps `LastByteSent − LastByteAcked ≤ rwnd`.' },
  { topic: 'flow', front: 'Zero window', back: 'rwnd = 0 and the receiver has nothing to send → the sender sends 1-byte probes until an ACK shows space.' },
  /* Connection setup and teardown */
  { topic: 'tcpmgmt', front: 'Three-way handshake numbers', back: 'SYN (Seq x) → SYN-ACK (Seq y, ACK **x+1**) → ACK (Seq x+1, ACK **y+1**). SYN and FIN each use one sequence number.' },
  { topic: 'tcpmgmt', front: 'Closing a connection', back: 'FIN → ACK → FIN → ACK: each direction closes separately. The side that closed first waits in **TIME-WAIT** in case its last ACK is lost.' },

  /* Congestion */
  { topic: 'cong', front: 'Costs of congestion', back: 'Delay grows as load nears capacity (even with infinite buffers, no loss) · retransmissions and unneeded duplicates waste capacity · drops downstream waste upstream work → **congestion collapse**.' },
  { topic: 'cong', front: 'End-to-end vs network-assisted', back: '**End-to-end** (TCP): infer congestion from loss or delay. **Network-assisted**: routers send explicit feedback (a bit, or a rate).' },
  { topic: 'cong', front: 'AIMD and slow start', back: 'In flight ≤ min(cwnd, rwnd), rate ≈ cwnd/RTT. Slow start doubles cwnd each RTT up to **ssthresh**; then +1 MSS per RTT. 3 dup ACKs → halve; timeout → cwnd = 1, ssthresh = ½ cwnd.' },

  /* Network layer */
  { topic: 'netlayer', front: 'Forwarding vs routing', back: '**Forwarding**: data plane, per router, per packet, ns, hardware. **Routing**: control plane, network-wide, seconds, software. Packets follow only the **installed** table.' },
  { topic: 'netlayer', front: 'Longest prefix match', back: 'If several entries match the destination, the one with the longest prefix wins.' },
  { topic: 'netlayer', front: 'Scheduling disciplines', back: 'FCFS · priority (low priority can starve) · round robin (fair, no starvation) · WFQ: class i gets wᵢ/Σwⱼ of the link.' },

  /* IPv4 */
  { topic: 'ipv4', front: 'IPv4 length fields', back: 'HLEN: 4-byte words (5 = 20 bytes) · total length: bytes, header included · offset: 8-byte units. Payload = total − HLEN×4.' },
  { topic: 'ipv4', front: 'TTL', back: 'Decremented at each router; at 0 the datagram is dropped and ICMP type 11 goes to the source. That\'s why the header checksum is recomputed per hop.' },

  /* Addressing */
  { topic: 'addr', front: 'Subnet', back: 'Interfaces that reach each other **without a router**. Each needs its own prefix, router-to-router links included. Prefix: global coordination; suffix: local.' },
  { topic: 'addr', front: 'DHCP', back: 'Discover → Offer → Request → ACK (UDP, broadcast). Also gives the gateway, DNS server and mask. Addresses are leased.' },
  { topic: 'addr', front: 'Special addresses', back: 'Host bits 0 = network · host bits 1 = directed broadcast · 255.255.255.255 = limited broadcast · 0.0.0.0 = this computer · 127.0.0.1 = loopback.' },

  /* Forwarding tables */
  { topic: 'fwd', front: 'Next hop', back: 'An address on a network the router is **directly attached** to ("direct" for its own networks). Renumber that address and static routes naming it break.' },
  { topic: 'fwd', front: 'Match plus action', back: 'Match header fields (wildcards OK) → forward, drop, modify or send to controller; priority breaks ties; counters. Router, switch, firewall and NAT are all special cases.' },

  /* Fragmentation */
  { topic: 'frag', front: 'Fragment arithmetic', back: 'Data per fragment = MTU − 20, rounded down to a multiple of 8. Offset = data position ÷ 8. MF = 1 on all but the last. Total length includes each fragment\'s own header.' },
  { topic: 'frag', front: 'Who fragments, who reassembles', back: 'IPv4: routers fragment; only the destination reassembles (ID + source group them). IPv6: only the source fragments; routers drop and report. DF set → drop and report the MTU.' },

  /* NAT */
  { topic: 'nat', front: 'NAT translation', back: 'Out: rewrite **source** (private IP, port) → (public IP, new port) and record it. In: rewrite **destination** back. Private ranges: 10/8, 172.16/12, 192.168/16.' },
  { topic: 'nat', front: 'NAT limits', back: 'Breaks layering (rewrites ports) · outside hosts can\'t reach inside servers without traversal · private addresses must still be unique within one network.' },

  /* IPv6 */
  { topic: 'ipv6', front: 'IPv6 header', back: '128-bit addresses · fixed 40 bytes · payload length excludes the header · hop limit = TTL · no checksum, no router fragmentation, no options.' },
  { topic: 'ipv6', front: 'Tunneling', back: 'The whole IPv6 datagram rides as the payload of an IPv4 datagram between tunnel endpoints (outer: B → E; inner: A → F).' },

  /* Routing */
  { topic: 'routing', front: 'Dijkstra update', back: 'Add the w with smallest D to N′, then for each neighbour v not in N′: `D(v) = min(D(v), D(w) + c(w,v))`. Change p(v) only if it drops.' },
  { topic: 'routing', front: 'Bellman-Ford / distance vector', back: '`Dx(y) = minᵥ { c(x,v) + Dv(y) }`; the minimizing v is the next hop. Decentralized, iterative, asynchronous; notify neighbours only on change.' },
  { topic: 'routing', front: 'OSPF vs BGP', back: '**OSPF**: intra-AS, link state, flood + Dijkstra, authenticated. **BGP**: inter-AS path vector; eBGP/iBGP; routes = prefix + AS-PATH + NEXT-HOP; policy-based.' },
  { topic: 'routing', front: 'Traceroute', back: 'UDP probes with TTL 1, 2, 3 … (3 each). Router n returns ICMP **11/0**; the destination returns **3/3** port unreachable, which ends the trace.' },

  /* Link layer */
  { topic: 'link', front: 'MAC vs IP', back: 'MAC: 48-bit, flat, portable, used on one link. IP: 32-bit, depends on subnet, end to end. Across routers, MACs change per hop; IPs don\'t.' },
  { topic: 'link', front: 'ARP', back: 'IP → MAC on the same subnet. Broadcast request (FF-FF-FF-FF-FF-FF), unicast reply, cached with a TTL (~20 min). Rides directly in Ethernet; routers don\'t forward it.' },
  { topic: 'link', front: 'Ethernet frame', back: 'Preamble 8 · dest MAC 6 · source MAC 6 · type 2 (0x0800 IPv4, 0x0806 ARP) · data 46–1500 · CRC 4.' }
];
