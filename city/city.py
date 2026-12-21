# GPL-2.0-only. OpenTTD 15.3 city economy, 2026-12-20.
from pathlib import Path
def sub(f,a,b,count=1):
 p=Path('src/'+f);s=p.read_text()
 assert a in s,(f,a)
 p.write_text(s.replace(a,b,count))
def before(f,a,b):sub(f,a,b+'\n'+a)
for f in ['company_cmd.cpp','widget.cpp','town_cmd.cpp','window.cpp','misc.cpp','spritecache.cpp','economy.cpp','saveload/misc_sl.cpp','timer/timer_game_economy.cpp']:
 before(f,'#include "'+('../' if '/' in f else '')+'safeguards.h"','#include <emscripten.h>')
def widget(i):return f'\n\tNWidget(WWT_EMPTY, INVALID_COLOUR, {7800+i}), SetFill(1, 0),\n'
for f,k,i in [('company_gui','company_finances_widgets',2),('company_gui','company_widgets',3),('industry_gui','industry_directory_widgets',4),('station_gui','station_view_widgets',5),('town_gui','town_directory_widgets',6),('news_gui','message_history',7),('graph_gui','company_value_graph_widgets',8),('industry_gui','build_industry_widgets',9)]:
 p=Path('src/'+f+'.cpp');s=p.read_text();pos=s.index('\n};',s.index('> _nested_'+k+' = {'))
 p.write_text(s[:pos]+widget(i)+s[pos:])
sub('genworld_gui.cpp','/* Generate */',widget(0)+'/* Generate */',2)
a='NWidget(WWT_PANEL, COLOUR_BROWN, WID_TV_INFO), SetMinimalSize(260, 32), SetResize(1, 0), SetFill(1, 0), EndContainer(),'
sub('town_gui.cpp',a,a+widget(1))
before('company_cmd.cpp','#include "safeguards.h"','''#include "station_base.h"
#include "station_cmd.h"
#include "station_map.h"
#include "clear_map.h"
#include "road_map.h"
#include "water_map.h"
#include "bridge_map.h"
#include "tunnelbridge_map.h"
#include "slope_func.h"
#include "tile_map.h"
#include "town_map.h"
#include "house.h"
#include "gfx_func.h"
#include "viewport_func.h"''')
# Mirror the engine's own operating result without booking another cash flow.
for item in ['income','expenses']:
 line='c->cur_economy.'+item+' -= cost.GetCost();'
 sub('company_cmd.cpp',line,line+'''
        if (!_networking && _game_mode == GM_NORMAL) {
            EM_ASM({if (globalThis.City && City.transport) City.transport($0,$1);},static_cast<int>(c->index.base()),-static_cast<double>(static_cast<int64_t>(cost.GetCost())));
        }''')
sub('company_cmd.cpp','return Company::Get(company)->money;', '''int hold = EM_ASM_INT({return globalThis.City ? City.hold($0) : 0;}, static_cast<int>(company.base()));
 return Company::Get(company)->money - hold;''')
sub('company_cmd.cpp','Company::~Company()\n{','Company::~Company()\n{\n EM_ASM({if(globalThis.City) City.drop($0);}, static_cast<int>(this->index.base()));')
before('company_cmd.cpp','void SubtractMoneyFromCompany(const CommandCost &cost)',r'''
static bool CityReady()
{
 return !_networking && _game_mode == GM_NORMAL && Company::IsValidID(_local_company);
}
static bool city_roads_dirty=false;
void CityRoadChanged(){ city_roads_dirty=true; }
static void CityRescanRoads()
{
 city_roads_dirty=false;
 EM_ASM({City.walk.start($0);},Map::SizeX());
 for(const Town *ct : Town::Iterate()){
  int xc=TileX(ct->xy),yc=TileY(ct->xy);
  for(int dx=-13;dx<=13;dx++)for(int dy=-13;dy<=13;dy++){
   if(xc+dx<=0 || yc+dy<=0 || xc+dx>=static_cast<int>(Map::SizeX())-1 || yc+dy>=static_cast<int>(Map::SizeY())-1) continue;
   auto piece=TileXY(xc+dx,yc+dy);
   if(IsNormalRoadTile(piece)){
    int bits=static_cast<int>(GetRoadBits(piece,RTT_ROAD));
    if(bits && !HasRoadWorks(piece) && static_cast<int>(GetDisallowedRoadDirections(piece))==0)EM_ASM({City.walk.street($0,$1,$2,$3,!!$4);},piece.base(),bits,ct->index.base(),static_cast<int>(_settings_game.vehicle.road_side),static_cast<int>(!IsTileFlat(piece) || IsBridgeAbove(piece)));
   }
   if(IsTileType(piece,MP_HOUSE) && IsHouseCompleted(piece)) EM_ASM({City.walk.door($0);},piece.base());
  }
 }
 for (TileIndex piece : Map::Iterate()) {
  if(IsBridgeTile(piece) && GetTunnelBridgeTransportType(piece)==TRANSPORT_ROAD && HasRoadTypeRoad(piece)){
   auto end=GetOtherBridgeEnd(piece);
   if(piece<end) EM_ASM({City.walk.bridge($0,$1,$2);},piece.base(),end.base(),static_cast<int>(_settings_game.vehicle.road_side),static_cast<int>(!IsTileFlat(piece) || IsBridgeAbove(piece)));
   continue;
  }
  if (!IsNormalRoadTile(piece) || HasRoadWorks(piece)) continue;
  int bits=static_cast<int>(GetRoadBits(piece,RTT_ROAD));
  if(bits && static_cast<int>(GetDisallowedRoadDirections(piece))==0) EM_ASM({City.walk.street($0,$1,-1,$2,!!$3);},piece.base(),bits,static_cast<int>(_settings_game.vehicle.road_side),static_cast<int>(!IsTileFlat(piece) || IsBridgeAbove(piece)));
 }
 EM_ASM({City.walk.finish();});
}
void CityRefreshRoads(){
 if(city_roads_dirty && CityReady() && EM_ASM_INT({return globalThis.City && City.active() && !City.initial();})) CityRescanRoads();
}
static void CitySync(bool towns)
{
 EM_ASM({City.player($0);}, static_cast<int>(_local_company.base()));
 for (const Company *c : Company::Iterate()) {
   const auto name = GetString(STR_COMPANY_NAME, c->index);
   EM_ASM({City.company($0,$1,$2,$3,UTF8ToString($4),$5);}, static_cast<int>(c->index.base()), static_cast<double>(static_cast<int64_t>(c->money)), static_cast<int>(c->is_ai), static_cast<int>(c->months_of_bankruptcy), name.c_str(),static_cast<double>(static_cast<int64_t>(c->current_loan)));
 }
 if (!towns) return;
 EM_ASM({City.scan();});
 for (const Town *t : Town::Iterate()) {
   int id=t->index.base();
   const auto name = GetString(STR_TOWN_NAME, t->index);
   int x=TileX(t->xy), y=TileY(t->xy);
   int need=EM_ASM_INT({return City.town($0,$1,$2,$3,UTF8ToString($4));},id,x,y,t->cache.population,name.c_str());
   if (!need) continue;
   for(int d=0;d<=16 && need;d++) for(int a=-d;a<=d && need;a++) for(int b=-d;b<=d && need;b++){
     if (std::max(std::abs(a),std::abs(b))!=d || x+a<=0 || y+b<=0 || x+a>=static_cast<int>(Map::SizeX())-1 || y+b>=static_cast<int>(Map::SizeY())-1) continue;
     auto tile=TileXY(x+a,y+b);
     if (IsTileType(tile,MP_HOUSE) && GetTownIndex(tile)==t->index && IsHouseCompleted(tile) && HouseSpec::Get(GetHouseType(tile))->building_flags.Test(BuildingFlag::Size1x1))
       need=EM_ASM_INT({return City.site($0,$1,$2,$3);},id,tile.base(),x+a,y+b);
   }
 }
 CityRescanRoads();
 EM_ASM({City.civic.begin();});
 for (const Town *t : Town::Iterate()) {
  int tid=t->index.base(),cx=TileX(t->xy),cy=TileY(t->xy);
  int need=EM_ASM_INT({return City.civic.need($0);},tid);
  for(int r=0;r<=32 && need;++r) for(int a=-r;a<=r && need;++a) for(int b=-r;b<=r && need;++b){
   if(std::max(std::abs(a),std::abs(b))!=r || cx+a<3 || cy+b<3 || cx+a>=static_cast<int>(Map::SizeX())-3 || cy+b>=static_cast<int>(Map::SizeY())-3)continue;
   auto tile=TileXY(cx+a,cy+b);
   if((need&1) && IsTileType(tile,MP_CLEAR) && IsTileFlat(tile) && !IsBridgeAbove(tile)){
    need=EM_ASM_INT({return City.civic.claim($0,$1,0);},tid,tile.base());
   }else if((need&1) && IsTileType(tile,MP_HOUSE) && GetTownIndex(tile)==t->index && IsHouseCompleted(tile) && HouseSpec::Get(GetHouseType(tile))->building_flags.Test(BuildingFlag::Size1x1)){
    need=EM_ASM_INT({return City.civic.claim($0,$1,1);},tid,tile.base());
   }else if((need&2) && IsTileType(tile,MP_WATER) && IsCoast(tile) && !IsBridgeAbove(tile)){
    DiagDirection dir=GetInclinedSlopeDirection(GetTileSlope(tile));
    if(dir==INVALID_DIAGDIR)continue;
    auto delta=TileOffsByDiagDir(ReverseDiagDir(dir));
    auto berth=tile+delta;
    if(IsTileType(berth,MP_WATER)&&IsTileFlat(berth)&&IsTileType(berth+delta,MP_WATER)&&IsTileFlat(berth+delta))
     need=EM_ASM_INT({return City.civic.claim($0,$1,2);},tid,tile.base());
   }
  }
 }
 // Survey existing flat vacant sites without terraforming, replacing houses
 // or drawing a campus on farmland, roads, bridges and working businesses.
 for(const Town *t : Town::Iterate()){
  if(t->cache.population<100) continue;
  const int tid=t->index.base(),cx=TileX(t->xy),cy=TileY(t->xy);
  for(int a=-12;a<=12;++a)for(int b=-12;b<=12;++b){
   const int x=cx+a,y=cy+b;
   if(x<3 || y<3 || x>=static_cast<int>(Map::SizeX())-3 || y>=static_cast<int>(Map::SizeY())-3)continue;
   const auto tile=TileXY(x,y);
   if(!IsTileType(tile,MP_CLEAR)||!IsTileFlat(tile)||IsBridgeAbove(tile)||GetClearGround(tile)==CLEAR_FIELDS)continue;
   const bool road=IsTileType(TileXY(x-1,y),MP_ROAD)||IsTileType(TileXY(x+1,y),MP_ROAD)||IsTileType(TileXY(x,y-1),MP_ROAD)||IsTileType(TileXY(x,y+1),MP_ROAD);
   EM_ASM({City.civic.campus($0,$1,$2,$3,!!$4);},tid,tile.base(),a,b,static_cast<int>(road));
  }
 }
 EM_ASM({City.civic.end();});
 for (const Station *st : Station::Iterate()) {
   if (st->town != nullptr) EM_ASM({City.station($0,$1,$2,$3);},static_cast<int>(st->index.base()),static_cast<int>(st->town->index.base()),TileX(st->xy),TileY(st->xy));
 }
}
static void CityPost()
{
 for(Company *c : Company::Iterate()){
   int cost=EM_ASM_INT({return City.charge($0);},static_cast<int>(c->index.base()));
   if(cost) SubtractMoneyFromAnyCompany(c,CommandCost(EXPENSES_OTHER,Money{cost}));
 }
 int tile=EM_ASM_INT({return City.focus();});
 if(tile>0 && static_cast<uint32_t>(tile)<Map::Size()) ScrollMainWindowToTile(TileIndex{static_cast<uint32_t>(tile)});
}
void CityDay(bool month)
{
 if(!CityReady() || !EM_ASM_INT({return globalThis.City && City.active();})) return;
 bool init=EM_ASM_INT({return City.initial();});
 CitySync(init || month);
 EM_ASM({City.day($0,$1);},TimerGameEconomy::date.base(),static_cast<int>(month));
 CityPost();
 if(month || init) MarkWholeScreenDirty();
}
bool CityEnabled(int n)
{
 return !_networking && (n==0 || (_game_mode==GM_NORMAL && EM_ASM_INT({return globalThis.City && City.active();})));
}
void CityEvent(int k,int id,int row,int col)
{
 if(!CityEnabled(k)) return;
 if(k!=0){
   if(!CityReady()) return;
   CitySync(EM_ASM_INT({return City.initial();}));
 }
 EM_ASM({City.click($0,$1,$2,$3);},k,id,row,col);
 if(k==11){
  int port=EM_ASM_INT({return City.civic.request();});
  if(port>0 && static_cast<uint32_t>(port)<Map::Size()){
   TileIndex tile{static_cast<uint32_t>(port)};
   bool ok=IsTileType(tile,MP_WATER) && IsCoast(tile) && Command<CMD_BUILD_DOCK>::Post(STR_ERROR_CAN_T_BUILD_DOCK_HERE,tile,StationID::Invalid(),true);
   EM_ASM({City.civic.docked($0,$1);},port,static_cast<int>(ok));
  }
 }
 if(k!=0) CityPost();
 MarkWholeScreenDirty();
}
''')
before('timer/timer_game_economy.cpp','\t/* Make a temporary copy of the timers','\textern void CityDay(bool);\n\tCityDay(new_month);')
sub('misc.cpp','if (reset_settings) MakeNewgameSettingsLive();','''if (reset_settings) MakeNewgameSettingsLive();
 EM_ASM({if(globalThis.City) City.reset($0);},static_cast<int>(_game_mode==GM_NORMAL));''')
sub('genworld_gui.cpp','case WID_GL_GENERATE_BUTTON: { // Generate','case WID_GL_GENERATE_BUTTON: { // Generate\n\t\t\textern void CityStart(); CityStart();')
sub('misc.cpp','#include <emscripten.h>','#include <emscripten.h>\nvoid CityStart() { EM_ASM({if(globalThis.City) City.start();}); }')
before('economy.cpp','\tst->town->received[cs->town_acceptance_effect].new_act += accepted_total;', ''' if (!_networking && accepted_total && distance && (cs->town_acceptance_effect==TAE_MAIL || IsCargoInClass(cargo_type,CargoClass::Passengers))) {
 EM_ASM({if(globalThis.City) City.deliver($0,$1,$2,$3,$4,$5);},static_cast<int>(st->index.base()),static_cast<int>(st->town->index.base()),accepted_total,static_cast<int>(cs->town_acceptance_effect==TAE_MAIL),TileX(st->xy),TileY(st->xy));
 }''')
before('saveload/misc_sl.cpp','static const SaveLoad _view_desc[]','static std::string city_data;')
sub('saveload/misc_sl.cpp','static const SaveLoad _view_desc[] = {','static const SaveLoad _view_desc[] = {\n SLEG_SSTR("city_v1",city_data,SLE_STR),')
before('saveload/misc_sl.cpp','\t\tSlTableHeader(_view_desc);','''  int len=EM_ASM_INT({return globalThis.City ? City.prepare() : 0;});
  city_data.resize(len);
  if(len) EM_ASM({City.copy(HEAPU8,$0);},city_data.data());''')
sub('saveload/misc_sl.cpp','SlCompatTableHeader(_view_desc, _view_sl_compat);','SlCompatTableHeader(_view_desc, _view_sl_compat);\\n'.replace('\\n','\n')+'  city_data.clear();')
s='if (!IsSavegameVersionBefore(SLV_RIFF_TO_ARRAY) && SlIterateArray() != -1) SlErrorCorrupt("Too many DATE entries");'
p=Path('src/saveload/misc_sl.cpp');txt=p.read_text();i=txt.rindex(s)
p.write_text(txt[:i]+'''if(!EM_ASM_INT({return City.load(UTF8ToString($0));},city_data.c_str())) SlErrorCorrupt("Invalid economy records");
  '''+txt[i:])

before('widget.cpp','void NWidgetLeaf::Draw(const Window *w)',r'''
static void CityDrawRow(const Window *w,int k,Rect r)
{
 int rows=EM_ASM_INT({return City.height($0);},k);
 char buf[4096]={};
 EM_ASM({stringToUTF8(City.rows($0,$1),$2,4096);},k,static_cast<int>(w->window_number),buf+0);
 std::string_view rest(buf);
 for(int row=0;row<rows && !rest.empty();row++){
   auto split=rest.find('\n');
   auto line=rest.substr(0,split);
   rest=split==std::string_view::npos ? std::string_view{} : rest.substr(split+1);
   int n=1+std::count(line.begin(),line.end(),'|');
   for(int i=0;i<n;i++){
     auto end=line.find('|');
     auto label=line.substr(0,end);
     if(end!=std::string_view::npos) line.remove_prefix(end+1);
     Rect part{r.left+r.Width()*i/n,r.top+r.Height()*row/rows,r.left+r.Width()*(i+1)/n-1,r.top+r.Height()*(row+1)/rows-1};
     bool button=label.starts_with("+");
     bool warn=label.starts_with("!");
     if(button || warn) label.remove_prefix(1);
     DrawFrameRect(part,button?COLOUR_ORANGE:warn?COLOUR_RED:COLOUR_GREY,button?FrameFlags{}:FrameFlags{FrameFlag::Lowered});
     DrawString(part.left+2,part.right-2,part.top+(part.Height()-GetCharacterHeight(FS_NORMAL))/2,label,button?TC_BLACK:TC_WHITE,SA_CENTER);
   }
 }
}
''')
p=Path('src/widget.cpp');s=p.read_text()
a='if (this->index >= 0) w->UpdateWidgetSize(this->index, size, padding, fill, resize);'
i=s.rindex(a)
s=s[:i]+'''if (this->index>=7800 && this->index<7810 && this->type==WWT_EMPTY) {
  extern bool CityEnabled(int);
  int k=this->index-7800;
  if(CityEnabled(k)){
    size.width=ScaleGUITrad(k==0?220:276);
    size.height=(GetCharacterHeight(FS_NORMAL)+ScaleGUITrad(5))*EM_ASM_INT({return City.height($0);},k);
  }else size={0,0};
 }else '''+s[i:]
a='if (this->index >= 0) w->DrawWidget(r, this->index);';i=s.rindex(a)
p.write_text(s[:i]+'if(this->index>=7800 && this->index<7810 && this->type==WWT_EMPTY) CityDrawRow(w,this->index-7800,r); else '+s[i:])
before('window.cpp','\tw->OnClick(pt, widget_index, click_count);', ''' if(widget_index>=7800 && widget_index<7810 && widget_type==WWT_EMPTY){
  extern void CityEvent(int,int,int,int);
  auto r=nw->GetCurrentRect();
  int k=widget_index-7800;
  int rows=EM_ASM_INT({return City.height($0);},k);
  CityEvent(k,static_cast<int>(w->window_number),(y-r.top)*rows/r.Height(),(x-r.left)*10000/r.Width());
  return;
 }''')
# High-resolution city and rolling stock, 4 source pixels per normal pixel.
before('town_cmd.cpp','\t/* Add a house on top of the ground? */',''' if(!IsTransparencySet(TO_HOUSES)){
  auto town_index=GetTownIndex(ti->tile);
  const Town *city=Town::Get(town_index);
  HouseID master=house_id;
  auto lot=ti->tile+GetHouseNorthPart(master);
  auto origin=RemapCoords(ti->x,ti->y,ti->z);
  int art=EM_ASM_INT({return globalThis.City && City.modern ? City.modern.house($0,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) : -1;},
   ti->tile.base(),town_index.base(),master,GetHouseBuildingStage(ti->tile),GetHouseAge(ti->tile).base(),
   static_cast<int>(GetTownRadiusGroup(city,ti->tile)),city->cache.population,HouseSpec::Get(master)->population,
   static_cast<int>(TimerGameTick::counter/7),origin.x,origin.y,lot.base());
  if(art>=0 && (art<256 || (art>=704 && (art<1280 || (art>=1840 && art<1852))))){
    SpriteBounds bounds{{}, {16,16,42}, {}};
    AddSortableSpriteToDraw(SPRITE_MASK-17-art,PAL_NONE,ti->x,ti->y,ti->z,bounds,false);
    return;
  }
 }''')
sub('openttd.cpp','TimerManager<TimerGameTick>::Elapsed(1);','''TimerManager<TimerGameTick>::Elapsed(1);
  if(TimerGameTick::counter % 2 == 0){extern void CityPedestrianTick(); CityPedestrianTick();}
  if(TimerGameTick::counter % 4 == 0) MarkWholeScreenDirty();''')
before('vehicle.cpp','#include "safeguards.h"','#include <emscripten.h>')
before('vehicle.cpp','\tStartSpriteCombine();',''' if(!shadowed && !v->vehstatus.Test(VehState::Crashed) && v->direction < DIR_END &&
   (v->type==VEH_ROAD || v->type==VEH_TRAIN || v->type==VEH_SHIP || (v->type==VEH_AIRCRAFT && v->IsPrimaryVehicle()))){
  bool people=v->cargo_cap>0 && IsCargoInClass(v->cargo_type,CargoClass::Passengers);
  int model=0;
  if(v->type==VEH_ROAD) model=people ? (v->cargo_cap<20?0:1) : (v->cargo_cap<20?2:3);
  if(v->type==VEH_TRAIN) model=Train::From(v)->IsEngine()?4:(people?5:(v->cargo.TotalCount()>0?6:7));
  if(v->type==VEH_SHIP) model=people?8:9;
  if(v->type==VEH_AIRCRAFT) model=v->subtype==AIR_HELICOPTER?10:11;
  int phase=v->cur_speed>0 ? 1+((TimerGameTick::counter/7)&1) : 0;
  int code=256+model*24+static_cast<int>(v->direction)*3+phase;
  if(v->type==VEH_AIRCRAFT && v->engine_type.base()>=215 && v->engine_type.base()<=255){
   code=3644+(v->engine_type.base()-215)*24+static_cast<int>(v->direction)*3+phase;
  }
  if(v->type==VEH_ROAD){
   uint mix=v->index.base()*2654435761U;
   int body=people ? (v->cargo_cap<20 ? 12+((mix>>16)%2) : 14+((mix>>16)%6)) : 20+((mix>>16)%12);
   code=2876+body*24+static_cast<int>(v->direction)*3+phase;
  }
  AddSortableSpriteToDraw(SPRITE_MASK-17-code,PAL_NONE,v->x_pos,v->y_pos,v->z_pos,v->bounds,false);
  return;
 }''')
# The buy window and the map share the matching airframe (west-facing, stopped).
before('aircraft_cmd.cpp','const Engine *e = Engine::Get(engine);\n\tuint8_t spritenum = e->VehInfo<AircraftVehicleInfo>().image_index;', '''if (engine.base() >= 215 && engine.base() <= 255) {
  result->Set(SPRITE_MASK-17-(3644+(engine.base()-215)*24+static_cast<int>(DIR_W)*3));
  return;
 }''')
sub('aircraft_cmd.cpp','if (!(AircraftVehInfo(engine)->subtype & AIR_CTOL)) {','if ((engine.base()<215 || engine.base()>255) && !(AircraftVehInfo(engine)->subtype & AIR_CTOL)) {')
sub('tree_cmd.cpp','te[i].sprite = sprite;','''te[i].sprite = sprite;
    if(!IsTransparencySet(TO_TREES)){
     int stage=(i==trees-1)?static_cast<int>(GetTreeGrowth(ti->tile)):3;
     uint species=static_cast<uint>(GetTreeType(ti->tile));
     uint mix=ti->tile.base()*2654435761U + i*1013904223U;
     uint form=species<12 ? species : species<20 ? (index>=164 ? 12+(species&1) : (species&1)) : species==27 ? 16 : species<32 ? 14+(species&1) : 17+(species%3);
     uint wind=((TimerGameTick::counter/7)+(mix>>24))&3;
     te[i].sprite=SPRITE_MASK-17-1280-(form*7+std::min(stage,6))*4-wind;
     pal=PAL_NONE;
    }''')
before('industry_cmd.cpp','\t\tAddSortableSpriteToDraw(image, SpriteLayoutPaletteTransform(image, dits->building.pal','''  if(!IsTransparencySet(TO_INDUSTRIES) && !IsTileOnWater(ti->tile)){
    int design=(static_cast<int>(ind->type)%16)*2+(static_cast<int>(gfx)&1);
    int code=572+design*4+((TimerGameTick::counter/7+ti->tile.base())&3);
    if(GetIndustryConstructionStage(ti->tile)<3 && !indts->anim_state) code=16+GetIndustryConstructionStage(ti->tile)*4+((TimerGameTick::counter/7)&3);
    SpriteBounds bounds{{},{16,16,32},{}};
    AddSortableSpriteToDraw(SPRITE_MASK-17-code,PAL_NONE,ti->x,ti->y,ti->z,bounds,false);
    return;
  }''')
before('spritecache.cpp','\tassert(type != SpriteType::MapGen || IsMapgenSpriteID(sprite));',''' if(type==SpriteType::Normal && !encoder && !allocator){
  int id=-1;
  if(sprite>=SPRITE_MASK-4664 && sprite<=SPRITE_MASK-17) id=static_cast<int>(SPRITE_MASK-17-sprite);
  if(sprite==SPR_FLAT_GRASS_TILE) id=700;
  if(sprite==SPR_FLAT_BARE_LAND) id=701;

  if(id>=0){
   static UniquePtrSpriteAllocator art[4648];
   if(!art[id].data){
    SpriteLoader::SpriteCollection set{};
    auto &root=set.Root();
    bool vehicle=id>=256 && id<544, tree=(id>=544 && id<572) || (id>=1280 && id<1840), ground=id>=700 && id<704;
    root.width=(id>=1280 && id<1840)?160:(tree?128:256);root.height=(id>=1280 && id<1840)?208:(ground?128:(vehicle?192:(tree?192:448)));
    root.x_offs=(id>=1280 && id<1840)?-80:(tree?-64:-128);root.y_offs=(id>=1280 && id<1840)?-184:(ground?0:(vehicle?-112:(tree?-168:-320)));
    if(id>=2876 && id<4628){root.width=256;root.height=192;root.x_offs=-128;root.y_offs=-112;}
    else if(id>=1852 && id<2876){root.width=40;root.height=48;root.x_offs=-20;root.y_offs=-36;}
    root.colours.Set(SpriteComponent::RGB);root.colours.Set(SpriteComponent::Alpha);
    root.AllocateData(ZoomLevel::Min,root.width*root.height);
    EM_ASM({City.modern.draw($0,$1,$2,$3,HEAPU8);},id,root.data,root.width,root.height);
    auto enc=BlitterFactory::GetCurrentBlitter();
    ZoomLevels avail;avail.Set(ZoomLevel::Min);
    if(ResizeSprites(set,avail,enc)) enc->Encode(type,set,art[id]);
   }
   if(art[id].data) return art[id].data.get();
  }
 }''')
# Post-process cached normal sprites in native maximum zoom space. Leave mapgen, fonts and recolours intact.
before('spritecache.cpp','return encoder->Encode(sprite_type, sprite, allocator);','''if (sprite_type == SpriteType::Normal && encoder->Is32BppSupported()) {
  auto &root = sprite.Root();
  auto &normal = sprite[ZoomLevel::Normal];
  if (root.data && normal.data && root.width && root.height && root.width == normal.width * 4 && root.height == normal.height * 4) {
   int changed = EM_ASM_INT({return globalThis.City && City.detail ? City.detail.paint($0,$1,$2,$3,$4,$5,$6,HEAPU8) : 0;},
    id,root.data,normal.data,root.width,root.height,root.x_offs,root.y_offs);
   if (changed) {
    root.colours.Set(SpriteComponent::RGB);
    root.colours.Set(SpriteComponent::Alpha);
    for (ZoomLevel zoom = ZoomLevel::Normal - 1; zoom != ZoomLevel::End; zoom++) ResizeSpriteOut(sprite, zoom);
   }
  }
 }
 ''')

# Preserve the original palette and transparency in edge-directed enlargement.
sub('spritecache.cpp','*dst = src_ln[x / scaled_1];','''*dst = src_ln[x / scaled_1];
   int u=x/scaled_1, v=y/scaled_1, w=src_sprite.width;
   if(scaled_1>=2 && u>0 && v>0 && u+1<w && v+1<src_sprite.height){
    int dx=x%scaled_1, dy=y%scaled_1;
    int a=dx*2<scaled_1?-1:1, b=dy*2<scaled_1?-w:w;
    auto same=[](const auto &p,const auto &q){return p.m==q.m && p.a==q.a && p.r==q.r && p.g==q.g && p.b==q.b;};
    if(std::min(dx,scaled_1-1-dx)+std::min(dy,scaled_1-1-dy)<scaled_1/2 &&
       same(src_ln[u+a],src_ln[u+b]) && !same(src_ln[u+a],src_ln[u-b]) && !same(src_ln[u+b],src_ln[u-a])) *dst=src_ln[u+a];
   }''')

# Stock exchange in the standard graphs dropdown, using native window management.
before('window_type.h','\tWC_INVALID = 0xFFFF','\tWC_CITY_STOCK,')
before('toolbar_gui.cpp','static CallBackFunction ToolbarGraphsClick(Window *w)','''extern bool CityEnabled(int);
extern void ShowCityStock();''')
before('toolbar_gui.cpp','\tlist.push_back(MakeDropDownListStringItem(STR_GRAPH_MENU_OPERATING_PROFIT_GRAPH',''' if(CityEnabled(3)) list.push_back(MakeDropDownListStringItem(std::string("주식시장"), -40));''')
before('toolbar_gui.cpp','\t\tcase GRMN_OPERATING_PROFIT_GRAPH:', '\t\tcase -40: ShowCityStock(); break;')
before('window_type.h','\tWC_INVALID = 0xFFFF','\tWC_CITY_ASSET,')
before('graph_gui.cpp','#include "safeguards.h"','#include <emscripten.h>')
with Path('src/graph_gui.cpp').open('a') as out:
 out.write(r'''
extern void CityEvent(int,int,int,int);
extern bool CityEnabled(int);
struct CityStockWindow final : Window {
 uint elapsed = 0;
 CityStockWindow(WindowDesc &desc, WindowNumber n) : Window(desc) { this->InitNested(n); }
 std::string GetWidgetString(WidgetID wid, StringID str) const override {
  if(wid==0) return "주식시장";
  return Window::GetWidgetString(wid,str);
 }
 void UpdateWidgetSize(WidgetID wid,Dimension &sz,const Dimension &,Dimension &,Dimension &) override {
  if(wid!=1) return;
  sz.width=std::max(300,std::min(ScaleGUITrad(730),static_cast<int>(_screen.width)-8));
  sz.height=std::max(210,std::min(ScaleGUITrad(436),static_cast<int>(_screen.height)-ScaleGUITrad(65)));
 }
 void OnRealtimeTick(uint delta) override { elapsed+=delta; if(elapsed>=360){elapsed=0;this->SetDirty();} }
 void OnClick(Point pt,WidgetID wid,int) override {
  if(wid!=1)return;
  auto r=this->GetWidget<NWidgetBase>(1)->GetCurrentRect();
  CityEvent(10,0,pt.x-r.left,pt.y-r.top);
 }
 void DrawWidget(const Rect &r,WidgetID wid) const override {
  if(wid!=1||!CityEnabled(3))return;
  static int data[512*40];
  int count=EM_ASM_INT({return City.paint($0,$1,$2,HEAP32,HEAPU8);},data+0,r.Width(),r.Height());
  const Colours colours[]={COLOUR_GREY,COLOUR_DARK_BLUE,COLOUR_ORANGE,COLOUR_GREEN,COLOUR_RED,COLOUR_LIGHT_BLUE,COLOUR_BROWN,COLOUR_PALE_GREEN};
  const TextColour inks[]={TC_WHITE,TC_BLACK,TC_YELLOW,TC_LIGHT_BLUE,TC_GREEN,TC_RED};
  for(int i=0;i<count && i<512;++i){
   const int *p=data+i*40;
   int x=r.left+p[0],y=r.top+p[1];
   if(p[4]==90){GfxDrawLine(x,y,r.left+p[2],r.top+p[3],PC_WHITE,std::max(1,p[5]));continue;}
   Rect cell{x,y,x+p[2]-1,y+p[3]-1};
   if(p[4]==91)GfxFillRect(cell,PC_BLACK);
   if(p[4]>=0 && p[4]<16)DrawFrameRect(cell,colours[p[4]%8],p[4]<8?FrameFlags{FrameFlag::Lowered}:FrameFlags{});
   const char *label=reinterpret_cast<const char *>(p+7);
   if(*label && cell.Width()>5)DrawString(x+2,cell.right-2,y+std::max(0,(static_cast<int>(cell.Height())-static_cast<int>(GetCharacterHeight(FS_NORMAL)))/2),std::string_view(label),inks[p[5]%6],p[6]==1?SA_LEFT:p[6]==2?SA_RIGHT:SA_CENTER);
  }
 }
};
static constexpr std::initializer_list<NWidgetPart> _city_stock_parts={
 NWidget(NWID_HORIZONTAL),
 NWidget(WWT_CLOSEBOX,COLOUR_DARK_BLUE),
 NWidget(WWT_CAPTION,COLOUR_DARK_BLUE,0),SetStringTip(STR_GRAPH_COMPANY_VALUES_CAPTION,STR_TOOLTIP_WINDOW_TITLE_DRAG_THIS),
 NWidget(WWT_STICKYBOX,COLOUR_DARK_BLUE),
 EndContainer(),
 NWidget(WWT_EMPTY,INVALID_COLOUR,1),SetFill(1,0),
};
static WindowDesc _city_stock_desc(WDP_CENTER,"city_stock",0,0,WC_CITY_STOCK,WC_NONE,{},_city_stock_parts);
void ShowCityStock(){
 if(CityEnabled(3)) AllocateWindowDescFront<CityStockWindow>(_city_stock_desc,0);
}
struct CityAssetWindow final : Window {
 uint elapsed = 0;
 CityAssetWindow(WindowDesc &desc, WindowNumber n) : Window(desc) { this->InitNested(n); }
 std::string GetWidgetString(WidgetID wid, StringID str) const override {
  if(wid==0) return "건물 정보";
  return Window::GetWidgetString(wid,str);
 }
 void UpdateWidgetSize(WidgetID wid,Dimension &sz,const Dimension &,Dimension &,Dimension &) override {
  if(wid!=1) return;
  sz.width=std::max(300,std::min(ScaleGUITrad(570),static_cast<int>(_screen.width)-8));
  sz.height=std::max(210,std::min(ScaleGUITrad(352),static_cast<int>(_screen.height)-ScaleGUITrad(65)));
 }
 void OnRealtimeTick(uint delta) override { elapsed+=delta; if(elapsed>=360){elapsed=0;this->SetDirty();} }
 void OnClick(Point pt,WidgetID wid,int) override {
  if(wid!=1)return;
  auto r=this->GetWidget<NWidgetBase>(1)->GetCurrentRect();
  CityEvent(11,0,pt.x-r.left,pt.y-r.top);
 }
 void DrawWidget(const Rect &r,WidgetID wid) const override {
  if(wid!=1||!CityEnabled(3))return;
  static int data[512*40];
  int count=EM_ASM_INT({return City.property($0,$1,$2,HEAP32,HEAPU8);},data+0,r.Width(),r.Height());
  const Colours colours[]={COLOUR_GREY,COLOUR_DARK_BLUE,COLOUR_ORANGE,COLOUR_GREEN,COLOUR_RED,COLOUR_LIGHT_BLUE,COLOUR_BROWN,COLOUR_PALE_GREEN};
  const TextColour inks[]={TC_WHITE,TC_BLACK,TC_YELLOW,TC_LIGHT_BLUE,TC_GREEN,TC_RED};
  for(int i=0;i<count && i<512;++i){
   const int *p=data+i*40;
   int x=r.left+p[0],y=r.top+p[1];
   if(p[4]==92){
    if(p[5]>=0 && p[5]<1852) DrawSprite(SPRITE_MASK-17-p[5],PAL_NONE,x,y,nullptr,ZoomLevel::Normal);
    continue;
   }
   if(p[4]==90){GfxDrawLine(x,y,r.left+p[2],r.top+p[3],PC_WHITE,std::max(1,p[5]));continue;}
   Rect cell{x,y,x+p[2]-1,y+p[3]-1};
   if(p[4]==91)GfxFillRect(cell,PC_BLACK);
   if(p[4]>=0 && p[4]<16)DrawFrameRect(cell,colours[p[4]%8],p[4]<8?FrameFlags{FrameFlag::Lowered}:FrameFlags{});
   const char *label=reinterpret_cast<const char *>(p+7);
   if(*label && cell.Width()>5)DrawString(x+2,cell.right-2,y+std::max(0,(static_cast<int>(cell.Height())-static_cast<int>(GetCharacterHeight(FS_NORMAL)))/2),std::string_view(label),inks[p[5]%6],p[6]==1?SA_LEFT:p[6]==2?SA_RIGHT:SA_CENTER);
  }
 }
};
static constexpr std::initializer_list<NWidgetPart> _city_asset_parts={
 NWidget(NWID_HORIZONTAL),
 NWidget(WWT_CLOSEBOX,COLOUR_DARK_BLUE),
 NWidget(WWT_CAPTION,COLOUR_DARK_BLUE,0),SetStringTip(STR_GRAPH_COMPANY_VALUES_CAPTION,STR_TOOLTIP_WINDOW_TITLE_DRAG_THIS),
 NWidget(WWT_STICKYBOX,COLOUR_DARK_BLUE),
 EndContainer(),
 NWidget(WWT_EMPTY,INVALID_COLOUR,1),SetFill(1,0),
};
static WindowDesc _city_asset_desc(WDP_CENTER,"city_asset",0,0,WC_CITY_ASSET,WC_NONE,{},_city_asset_parts);
void ShowCityAsset(){
 if(CityEnabled(3)) AllocateWindowDescFront<CityAssetWindow>(_city_asset_desc,0);
}
''')
sub("company_cmd.cpp","if(k!=0) CityPost();", """if(k!=0) CityPost();
 if(EM_ASM_INT({return City.exchangeRequested();})){extern void ShowCityStock(); ShowCityStock();}""")

# Hit-test only drawn opaque pixels after normal tool/sign/vehicle handling.
before('viewport.cpp','#include "safeguards.h"','#include <emscripten.h>\n#include "town_map.h"')
before('viewport.cpp','\tbool result = CheckClickOnLandscape(vp, x, y);',''' extern bool CityEnabled(int);
 if(v==nullptr && CityEnabled(3) && !IsTransparencySet(TO_HOUSES)){
  int px=ScaleByZoom(x-vp.left,vp.zoom)+vp.virtual_left;
  int py=ScaleByZoom(y-vp.top,vp.zoom)+vp.virtual_top;
  Point base=TranslateXYToTileCoord(vp,x,y);
  int ground=base.x<0 ? -1 : static_cast<int>(TileVirtXY(base.x,base.y).base());
  int id=EM_ASM_INT({return City.findAsset($0,$1,$2);},px,py,ground);
  if(id>0 && static_cast<uint32_t>(id)<Map::Size()){
   TileIndex tile{static_cast<uint32_t>(id)};
   if(EM_ASM_INT({return City.civic.open($0);},id) || (IsTileType(tile,MP_HOUSE) && EM_ASM_INT({return City.openAsset($0,$1);},id,static_cast<int>(GetTownIndex(tile).base())))){
    extern void ShowCityAsset();
    ShowCityAsset();
    MarkWholeScreenDirty();
    return true;
   }
  }
 }''')

before('town_cmd.cpp','#include "safeguards.h"','#include "network/network.h"')
# Public buildings on available land. Preserve the original terrain and native dock command.
before('town_cmd.cpp','static void DrawTile_Town(TileInfo *ti)','''void DrawCityPublicSite(TileInfo *ti)
{
 if (_game_mode!=GM_NORMAL || IsTransparencySet(TO_HOUSES)) return;
 auto origin=RemapCoords(ti->x,ti->y,ti->z);
 int art=EM_ASM_INT({return globalThis.City ? City.civic.draw($0,$1,$2,$3) : -1;},ti->tile.base(),origin.x,origin.y,static_cast<int>(TimerGameTick::counter/7));
 if((art>=1840 && art<1852) || (art>=4628 && art<4648)){
  SpriteBounds bounds{{}, {16,16,42}, {}};
  AddSortableSpriteToDraw(SPRITE_MASK-17-art,PAL_NONE,ti->x,ti->y,ti->z,bounds,false);
 }
}''')
before('clear_cmd.cpp','\tDrawBridgeMiddle(ti, {});','\textern void DrawCityPublicSite(TileInfo *); DrawCityPublicSite(ti);')
sub('water_cmd.cpp','DrawShoreTile(ti->tileh);','DrawShoreTile(ti->tileh);\n\t\t\textern void DrawCityPublicSite(TileInfo *); DrawCityPublicSite(ti);')
before('town_cmd.cpp','\tif (t->flags.Test(TownFlag::IsGrowing)) {',''' if (_game_mode==GM_NORMAL && !_networking && _settings_game.economy.town_growth_rate!=0){
  int tier=EM_ASM_INT({return globalThis.City ? City.civic.boost($0) : 0;},t->index.base());
  if(tier>0 && !t->flags.Test(TownFlag::CustomGrowth)){
   t->fund_buildings_months=std::max<uint8_t>(t->fund_buildings_months,2);
   t->flags.Set(TownFlag::IsGrowing);
   t->grow_counter=std::min<uint16_t>(t->grow_counter,std::max(1,static_cast<int>(t->growth_rate)/(tier+1)));
   if(t->grow_counter>tier)t->grow_counter-=tier;
  }
 }''')

# Sidewalk walkers are independent world entities. Their graph is refreshed on the economy timer.
before('road_cmd.cpp','#include "safeguards.h"','#include <emscripten.h>\n#include "network/network.h"')
before('roadveh_cmd.cpp','#include "safeguards.h"','#include <emscripten.h>\n#include "network/network.h"')
before('road_cmd.cpp','CommandCost ret = Command<CMD_BUILD_ROAD>::Do(flags, tile, bits, rt, drd, TownID::Invalid());','''/* Snap a two-way surface road to the outward-facing end of an adjacent
         * compatible road bridge, including single-click and cross-axis construction.
         * Never extend the drag, touch another tile, change signs, or bypass costs. */
        if (!is_ai && drd == DRD_NONE && bits != ROAD_NONE && GetRoadTramType(rt) == RTT_ROAD &&
                (IsTileType(tile, MP_CLEAR) || IsTileType(tile, MP_TREES) ||
                 (IsNormalRoadTile(tile) && GetDisallowedRoadDirections(tile) == DRD_NONE))) {
            RoadBits joined = bits;
            for (DiagDirection side = DIAGDIR_BEGIN; side < DIAGDIR_END; side++) {
                TileIndex head = tile + TileOffsByDiagDir(side);
                if (!IsValidTile(head) || !IsBridgeTile(head) || GetTunnelBridgeTransportType(head) != TRANSPORT_ROAD) continue;
                if (GetTunnelBridgeDirection(head) != side || !CanConnectToRoad(tile, rt, side)) continue;
                joined |= DiagDirToRoadBits(side);
            }
            if (joined != bits) {
                DoCommandFlags probe = flags;
                probe.Reset(DoCommandFlag::Execute);
                if (Command<CMD_BUILD_ROAD>::Do(probe, tile, joined, rt, drd, TownID::Invalid()).Succeeded()) bits = joined;
            }
        }''')
before('road_cmd.cpp','static void DrawTile_Road(TileInfo *ti)','''void CityPedestrianTick()
{
 if (_networking || _game_mode!=GM_NORMAL) return;
 extern void CityRefreshRoads(); CityRefreshRoads();
 static int queue[32];
 int count=EM_ASM_INT({return globalThis.City && City.walk ? City.walk.step($0,HEAP32) : 0;},queue+0);
 for (int i=0;i<count && i<32;i++){
  if(queue[i]<=0 || static_cast<uint32_t>(queue[i])>=Map::Size())continue;
  TileIndex at{static_cast<uint32_t>(queue[i])};
  if(IsBridgeTile(at)){
   if(GetTunnelBridgeTransportType(at)!=TRANSPORT_ROAD || !HasRoadTypeRoad(at))continue;
  }else if(!IsNormalRoadTile(at) || HasRoadWorks(at) || static_cast<int>(GetDisallowedRoadDirections(at))!=0)continue;
  if(HasVehicleOnTile(at,[](const Vehicle *v){return v->type==VEH_ROAD;}))continue;
  EM_ASM({City.walk.permit($0);},queue[i]);
 }
}
void DrawCityTraffic(const TileInfo *ti, int deck)
{
 if(_networking || _game_mode!=GM_NORMAL || IsTransparencySet(TO_HOUSES))return;
 static int people[36];
 int count=EM_ASM_INT({return globalThis.City && City.walk ? City.walk.draw($0,$1,HEAP32,!!$2) : 0;},ti->tile.base(),people+0,static_cast<int>(deck>=0));
 for(int i=0;i<count && i<12;i++){
  int *p=people+3*i;
  if(p[2]<0||p[2]>=1792)continue;
  SpriteBounds bounds{{},{1,1,5},{}};
  AddSortableSpriteToDraw(SPRITE_MASK-17-1852-p[2],PAL_NONE,ti->x+p[0],ti->y+p[1],deck>=0 ? deck : GetSlopePixelZ(ti->x+p[0],ti->y+p[1],true),bounds,false);
 }
}''')
sub('road_cmd.cpp','\t\t\tDrawRoadBits(ti);','\t\t\tDrawRoadBits(ti);\n\t\t\tDrawCityTraffic(ti,-1);')
sub('roadveh_cmd.cpp','TileIndex tile = v->tile + TileOffsByDiagDir((DiagDirection)(rd.x & 3));','''TileIndex tile = v->tile + TileOffsByDiagDir((DiagDirection)(rd.x & 3));
  if (!_networking && v->IsFrontEngine() && EM_ASM_INT({return globalThis.City && City.walk && City.walk.stop($0) ? 1 : 0;},tile.base())) {
   v->cur_speed=0;
   return false;
  }''')

# New Korean maps only. Do not reorder the old generator table: saved seeds depend on it.
sub('town_gui.cpp','Listing TownDirectoryWindow::last_sorting = {false, 0};','Listing TownDirectoryWindow::last_sorting = {true, 1};')
before('town_cmd.cpp','bool GenerateTowns(TownLayout layout, std::optional<uint> number)',r'''
void CityRankNewTowns()
{
 if (_game_mode != GM_NORMAL || _settings_game.game_creation.town_name != 21) return;
 std::vector<Town *> ordered;
 for (Town *t : Town::Iterate()) ordered.push_back(t);
 std::sort(ordered.begin(), ordered.end(), [](const Town *a, const Town *b) {
  if (a->cache.population != b->cache.population) return a->cache.population > b->cache.population;
  return a->index.base() < b->index.base();
 });
 int rank = 0;
 for (Town *t : ordered) {
  char buf[96] = {};
  EM_ASM({if (globalThis.CityRankName) stringToUTF8(globalThis.CityRankName($0), $1, 96);}, rank, buf + 0);
  if (buf[0] != 0) {
   t->name = buf;
   t->cached_name.clear();
   t->UpdateVirtCoord();
  }
  ++rank;
 }
}
''')
before('genworld.cpp','\t\t\t\tGenerateIndustries();','\t\t\t\textern void CityRankNewTowns(); CityRankNewTowns();')

sub('road_cmd.cpp',"static CommandCost RemoveRoad(TileIndex tile, DoCommandFlags flags, RoadBits pieces, RoadTramType rtt, bool town_check)\n{","static CommandCost RemoveRoad(TileIndex tile, DoCommandFlags flags, RoadBits pieces, RoadTramType rtt, bool town_check)\n{\n if(flags.Test(DoCommandFlag::Execute)){extern void CityRoadChanged();CityRoadChanged();}")
sub('road_cmd.cpp',"CommandCost CmdBuildRoad(DoCommandFlags flags, TileIndex tile, RoadBits pieces, RoadType rt, DisallowedRoadDirections toggle_drd, TownID town_id)\n{","CommandCost CmdBuildRoad(DoCommandFlags flags, TileIndex tile, RoadBits pieces, RoadType rt, DisallowedRoadDirections toggle_drd, TownID town_id)\n{\n if(flags.Test(DoCommandFlag::Execute)){extern void CityRoadChanged();CityRoadChanged();}")
before('road_cmd.cpp','#include "safeguards.h"','#include "bridge_map.h"')
before('tunnelbridge_cmd.cpp','#include "safeguards.h"','extern void DrawCityTraffic(const TileInfo *,int);')
before('tunnelbridge_cmd.cpp','BridgePillarFlags blocked_pillars;','if(transport_type==TRANSPORT_ROAD && HasRoadTypeRoad(ti->tile) && !IsInvisibilitySet(TO_BRIDGES)) DrawCityTraffic(ti,-1);')
before('tunnelbridge_cmd.cpp','/* draw roof, the component of the bridge which is logically between the vehicle and the camera */','if(transport_type==TRANSPORT_ROAD && HasRoadTypeRoad(rampsouth) && !IsInvisibilitySet(TO_BRIDGES)) DrawCityTraffic(ti,bridge_z);')
before('tunnelbridge_cmd.cpp','MarkBridgeDirty(tile_start, tile_end, AxisToDiagDir(direction), z_start);','if(transport_type==TRANSPORT_ROAD){extern void CityRoadChanged();CityRoadChanged();}')
before('tunnelbridge_cmd.cpp','UpdateCompanyRoadInfrastructure(GetRoadTypeRoad(tile), GetRoadOwner(tile, RTT_ROAD), -(int)(len * 2 * TUNNELBRIDGE_TRACKBIT_FACTOR));','{extern void CityRoadChanged();CityRoadChanged();}')
