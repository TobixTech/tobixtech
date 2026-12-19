const assert=require("node:assert/strict")
const {test}=require("node:test")
const {filterRooms,parseRoomsExtras,prepareRoomRequest,roomRequestEndpoint}=require("../src/campus/rooms-model.ts")
const {roommateMatchReasons}=require("../src/roommates/model.ts")

const draft={name:" Example Student ",phone:"+234 800 000 0000",min:"",max:"120000",area:" Oye ",
  notes:" Near a main road ",roomType:"self_con",occupants:1,moveIn:"flexible",
  amenities:["not-sent","water","water"],roommates:false}

test("room request uses the published first-party website contract and requires a contact and yearly maximum",()=>{
  assert.equal(roomRequestEndpoint,"https://tobixfuoye.com.ng/api/accommodation/request")
  assert.deepEqual(prepareRoomRequest(draft),{full_name:"Example Student",whatsapp:"+2348000000000",
    area:"Oye",budget_min:0,budget_max:120000,room_type:"self_con",occupants_pref:1,
    move_in_window:"flexible",open_to_roommates:false,must_haves:["water"],notes:"Near a main road"})
  for(const changes of [{max:""},{min:"130000"},{name:""},{phone:"123"},{roomType:"other"},{occupants:9}]){
    assert.throws(()=>prepareRoomRequest({...draft,...changes}))
  }
})

test("housing responds to real campus, area, amenity and video fields without assuming missing listing data",()=>{
  const row=(id,extras)=>({id,title:"Room "+id,summary:"",...parseRoomsExtras(extras)})
  const all=[row("A",{area:"Oye gate",campus:"oye",priceFrom:100000,availableRooms:1,amenities:["Water","Water"],hasVideo:true}),
    row("B",{area:"Ikole east",campus:"ikole",priceFrom:90000,availableRooms:0,amenities:["Water"],hasVideo:false}),
    row("C",{area:"Off campus",campus:"unknown",availableRooms:-4,amenities:["Power"]})]
  assert.deepEqual(all[0].amenities,["Water"])
  assert.equal(all[1].availableRooms,0)
  assert.equal(all[2].availableRooms,undefined)
  assert.equal(all[2].campus,undefined)
  assert.deepEqual(filterRooms(all,{campus:"oye",area:"Oye gate",amenity:"Water",videoOnly:true}).map(x=>x.id),["A"])
  assert.deepEqual(filterRooms(all,{sort:"price"}).map(x=>x.id),["B","A","C"])
  assert.deepEqual(all.map(x=>x.id),["A","B","C"])
})

test("roommate reasons use stated preferences only and don't make up compatibility",()=>{
  const a={area:"oye",sleep:"early",study:"quiet",budget:150000}
  assert.deepEqual(roommateMatchReasons(a,{...a,budget:140000}),["Same campus","Within your budget","Same sleep schedule","Same study preference"])
  assert.deepEqual(roommateMatchReasons(a,{area:"ikole",sleep:"late",study:"lively",budget:200000}),[])
  assert.deepEqual(roommateMatchReasons({...a,area:"any",sleep:"flexible",study:"either"},{...a,area:"any",budget:160000}),[])
})
