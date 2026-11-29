/**
 * Pure Node.js PS4 .PKG Inspector & Unpacker
 * Ported from Muggle345/PKGInstall (shadPS4 PKG/PFS0/PFSC & PSF parser).
 * Uses Node.js built-in crypto (RSA-PKCS1, AES-128-CBC, AES-128-XTS, HMAC-SHA256) and zlib.
 */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const PKG_MAGIC = 0x7F434E54;
const PFSC_MAGIC = 0x43534650;
const PSF_MAGIC = 0x00505346;

const PFS_FILE = 2;
const PFS_DIR = 3;
const PFS_CURRENT_DIR = 4;

const PKG_CONTENT_FLAGS = [
  [0x100000, 'FIRST_PATCH'],
  [0x200000, 'PATCHGO'],
  [0x400000, 'REMASTER'],
  [0x800000, 'PS_CLOUD'],
  [0x2000000, 'GD_AC'],
  [0x4000000, 'NON_GAME'],
  [0x8000000, 'UNKNOWN_0x8000000'],
  [0x40000000, 'SUBSEQUENT_PATCH'],
  [0x41000000, 'DELTA_PATCH'],
  [0x60000000, 'CUMULATIVE_PATCH']
];

const PKG_ENTRY_NAMES = {"1":"digests","16":"entry_keys","32":"image_key","128":"general_digests","256":"metas","512":"entry_names","1024":"license.dat","1025":"license.info","1026":"nptitle.dat","1027":"npbind.dat","1028":"selfinfo.dat","1030":"imageinfo.dat","1031":"target-deltainfo.dat","1032":"origin-deltainfo.dat","1033":"psreserved.dat","4096":"param.sfo","4097":"playgo-chunk.dat","4098":"playgo-chunk.sha","4099":"playgo-manifest.xml","4100":"pronunciation.xml","4101":"pronunciation.sig","4102":"pic1.png","4103":"pubtoolinfo.dat","4104":"app/playgo-chunk.dat","4105":"app/playgo-chunk.sha","4106":"app/playgo-manifest.xml","4107":"shareparam.json","4108":"shareoverlayimage.png","4109":"save_data.png","4110":"shareprivacyguardimage.png","4608":"icon0.png","4609":"icon0_00.png","4610":"icon0_01.png","4611":"icon0_02.png","4612":"icon0_03.png","4613":"icon0_04.png","4614":"icon0_05.png","4615":"icon0_06.png","4616":"icon0_07.png","4617":"icon0_08.png","4618":"icon0_09.png","4619":"icon0_10.png","4620":"icon0_11.png","4621":"icon0_12.png","4622":"icon0_13.png","4623":"icon0_14.png","4624":"icon0_15.png","4625":"icon0_16.png","4626":"icon0_17.png","4627":"icon0_18.png","4628":"icon0_19.png","4629":"icon0_20.png","4630":"icon0_21.png","4631":"icon0_22.png","4632":"icon0_23.png","4633":"icon0_24.png","4634":"icon0_25.png","4635":"icon0_26.png","4636":"icon0_27.png","4637":"icon0_28.png","4638":"icon0_29.png","4639":"icon0_30.png","4640":"pic0.png","4672":"snd0.at9","4673":"pic1_00.png","4674":"pic1_01.png","4675":"pic1_02.png","4676":"pic1_03.png","4677":"pic1_04.png","4678":"pic1_05.png","4679":"pic1_06.png","4680":"pic1_07.png","4681":"pic1_08.png","4682":"pic1_09.png","4683":"pic1_10.png","4684":"pic1_11.png","4685":"pic1_12.png","4686":"pic1_13.png","4687":"pic1_14.png","4688":"pic1_15.png","4689":"pic1_16.png","4690":"pic1_17.png","4691":"pic1_18.png","4692":"pic1_19.png","4693":"pic1_20.png","4694":"pic1_21.png","4695":"pic1_22.png","4696":"pic1_23.png","4697":"pic1_24.png","4698":"pic1_25.png","4699":"pic1_26.png","4700":"pic1_27.png","4701":"pic1_28.png","4702":"pic1_29.png","4703":"pic1_30.png","4704":"changeinfo/changeinfo.xml","4705":"changeinfo/changeinfo_00.xml","4706":"changeinfo/changeinfo_01.xml","4707":"changeinfo/changeinfo_02.xml","4708":"changeinfo/changeinfo_03.xml","4709":"changeinfo/changeinfo_04.xml","4710":"changeinfo/changeinfo_05.xml","4711":"changeinfo/changeinfo_06.xml","4712":"changeinfo/changeinfo_07.xml","4713":"changeinfo/changeinfo_08.xml","4714":"changeinfo/changeinfo_09.xml","4715":"changeinfo/changeinfo_10.xml","4716":"changeinfo/changeinfo_11.xml","4717":"changeinfo/changeinfo_12.xml","4718":"changeinfo/changeinfo_13.xml","4719":"changeinfo/changeinfo_14.xml","4720":"changeinfo/changeinfo_15.xml","4721":"changeinfo/changeinfo_16.xml","4722":"changeinfo/changeinfo_17.xml","4723":"changeinfo/changeinfo_18.xml","4724":"changeinfo/changeinfo_19.xml","4725":"changeinfo/changeinfo_20.xml","4726":"changeinfo/changeinfo_21.xml","4727":"changeinfo/changeinfo_22.xml","4728":"changeinfo/changeinfo_23.xml","4729":"changeinfo/changeinfo_24.xml","4730":"changeinfo/changeinfo_25.xml","4731":"changeinfo/changeinfo_26.xml","4732":"changeinfo/changeinfo_27.xml","4733":"changeinfo/changeinfo_28.xml","4734":"changeinfo/changeinfo_29.xml","4735":"changeinfo/changeinfo_30.xml","4736":"icon0.dds","4737":"icon0_00.dds","4738":"icon0_01.dds","4739":"icon0_02.dds","4740":"icon0_03.dds","4741":"icon0_04.dds","4742":"icon0_05.dds","4743":"icon0_06.dds","4744":"icon0_07.dds","4745":"icon0_08.dds","4746":"icon0_09.dds","4747":"icon0_10.dds","4748":"icon0_11.dds","4749":"icon0_12.dds","4750":"icon0_13.dds","4751":"icon0_14.dds","4752":"icon0_15.dds","4753":"icon0_16.dds","4754":"icon0_17.dds","4755":"icon0_18.dds","4756":"icon0_19.dds","4757":"icon0_20.dds","4758":"icon0_21.dds","4759":"icon0_22.dds","4760":"icon0_23.dds","4761":"icon0_24.dds","4762":"icon0_25.dds","4763":"icon0_26.dds","4764":"icon0_27.dds","4765":"icon0_28.dds","4766":"icon0_29.dds","4767":"icon0_30.dds","4768":"pic0.dds","4800":"pic1.dds","4801":"pic1_00.dds","4802":"pic1_01.dds","4803":"pic1_02.dds","4804":"pic1_03.dds","4805":"pic1_04.dds","4806":"pic1_05.dds","4807":"pic1_06.dds","4808":"pic1_07.dds","4809":"pic1_08.dds","4810":"pic1_09.dds","4811":"pic1_10.dds","4812":"pic1_11.dds","4813":"pic1_12.dds","4814":"pic1_13.dds","4815":"pic1_14.dds","4816":"pic1_15.dds","4817":"pic1_16.dds","4818":"pic1_17.dds","4819":"pic1_18.dds","4820":"pic1_19.dds","4821":"pic1_20.dds","4822":"pic1_21.dds","4823":"pic1_22.dds","4824":"pic1_23.dds","4825":"pic1_24.dds","4826":"pic1_25.dds","4827":"pic1_26.dds","4828":"pic1_27.dds","4829":"pic1_28.dds","4830":"pic1_29.dds","4831":"pic1_30.dds","5120":"trophy/trophy00.trp","5121":"trophy/trophy01.trp","5122":"trophy/trophy02.trp","5123":"trophy/trophy03.trp","5124":"trophy/trophy04.trp","5125":"trophy/trophy05.trp","5126":"trophy/trophy06.trp","5127":"trophy/trophy07.trp","5128":"trophy/trophy08.trp","5129":"trophy/trophy09.trp","5130":"trophy/trophy10.trp","5131":"trophy/trophy11.trp","5132":"trophy/trophy12.trp","5133":"trophy/trophy13.trp","5134":"trophy/trophy14.trp","5135":"trophy/trophy15.trp","5136":"trophy/trophy16.trp","5137":"trophy/trophy17.trp","5138":"trophy/trophy18.trp","5139":"trophy/trophy19.trp","5140":"trophy/trophy20.trp","5141":"trophy/trophy21.trp","5142":"trophy/trophy22.trp","5143":"trophy/trophy23.trp","5144":"trophy/trophy24.trp","5145":"trophy/trophy25.trp","5146":"trophy/trophy26.trp","5147":"trophy/trophy27.trp","5148":"trophy/trophy28.trp","5149":"trophy/trophy29.trp","5150":"trophy/trophy30.trp","5151":"trophy/trophy31.trp","5152":"trophy/trophy32.trp","5153":"trophy/trophy33.trp","5154":"trophy/trophy34.trp","5155":"trophy/trophy35.trp","5156":"trophy/trophy36.trp","5157":"trophy/trophy37.trp","5158":"trophy/trophy38.trp","5159":"trophy/trophy39.trp","5160":"trophy/trophy40.trp","5161":"trophy/trophy41.trp","5162":"trophy/trophy42.trp","5163":"trophy/trophy43.trp","5164":"trophy/trophy44.trp","5165":"trophy/trophy45.trp","5166":"trophy/trophy46.trp","5167":"trophy/trophy47.trp","5168":"trophy/trophy48.trp","5169":"trophy/trophy49.trp","5170":"trophy/trophy50.trp","5171":"trophy/trophy51.trp","5172":"trophy/trophy52.trp","5173":"trophy/trophy53.trp","5174":"trophy/trophy54.trp","5175":"trophy/trophy55.trp","5176":"trophy/trophy56.trp","5177":"trophy/trophy57.trp","5178":"trophy/trophy58.trp","5179":"trophy/trophy59.trp","5180":"trophy/trophy60.trp","5181":"trophy/trophy61.trp","5182":"trophy/trophy62.trp","5183":"trophy/trophy63.trp","5184":"trophy/trophy64.trp","5185":"trophy/trophy65.trp","5186":"trophy/trophy66.trp","5187":"trophy/trophy67.trp","5188":"trophy/trophy68.trp","5189":"trophy/trophy69.trp","5190":"trophy/trophy70.trp","5191":"trophy/trophy71.trp","5192":"trophy/trophy72.trp","5193":"trophy/trophy73.trp","5194":"trophy/trophy74.trp","5195":"trophy/trophy75.trp","5196":"trophy/trophy76.trp","5197":"trophy/trophy77.trp","5198":"trophy/trophy78.trp","5199":"trophy/trophy79.trp","5200":"trophy/trophy80.trp","5201":"trophy/trophy81.trp","5202":"trophy/trophy82.trp","5203":"trophy/trophy83.trp","5204":"trophy/trophy84.trp","5205":"trophy/trophy85.trp","5206":"trophy/trophy86.trp","5207":"trophy/trophy87.trp","5208":"trophy/trophy88.trp","5209":"trophy/trophy89.trp","5210":"trophy/trophy90.trp","5211":"trophy/trophy91.trp","5212":"trophy/trophy92.trp","5213":"trophy/trophy93.trp","5214":"trophy/trophy94.trp","5215":"trophy/trophy95.trp","5216":"trophy/trophy96.trp","5217":"trophy/trophy97.trp","5218":"trophy/trophy98.trp","5219":"trophy/trophy99.trp","5632":"keymap_rp/001.png","5633":"keymap_rp/002.png","5634":"keymap_rp/003.png","5635":"keymap_rp/004.png","5636":"keymap_rp/005.png","5637":"keymap_rp/006.png","5638":"keymap_rp/007.png","5639":"keymap_rp/008.png","5640":"keymap_rp/009.png","5641":"keymap_rp/010.png","5648":"keymap_rp/00/001.png","5649":"keymap_rp/00/002.png","5650":"keymap_rp/00/003.png","5651":"keymap_rp/00/004.png","5652":"keymap_rp/00/005.png","5653":"keymap_rp/00/006.png","5654":"keymap_rp/00/007.png","5655":"keymap_rp/00/008.png","5656":"keymap_rp/00/009.png","5657":"keymap_rp/00/010.png","5664":"keymap_rp/01/001.png","5665":"keymap_rp/01/002.png","5666":"keymap_rp/01/003.png","5667":"keymap_rp/01/004.png","5668":"keymap_rp/01/005.png","5669":"keymap_rp/01/006.png","5670":"keymap_rp/01/007.png","5671":"keymap_rp/01/008.png","5672":"keymap_rp/01/009.png","5673":"keymap_rp/01/010.png","5680":"keymap_rp/02/001.png","5681":"keymap_rp/02/002.png","5682":"keymap_rp/02/003.png","5683":"keymap_rp/02/004.png","5684":"keymap_rp/02/005.png","5685":"keymap_rp/02/006.png","5686":"keymap_rp/02/007.png","5687":"keymap_rp/02/008.png","5688":"keymap_rp/02/009.png","5689":"keymap_rp/02/010.png","5696":"keymap_rp/03/001.png","5697":"keymap_rp/03/002.png","5698":"keymap_rp/03/003.png","5699":"keymap_rp/03/004.png","5700":"keymap_rp/03/005.png","5701":"keymap_rp/03/006.png","5702":"keymap_rp/03/007.png","5703":"keymap_rp/03/008.png","5704":"keymap_rp/03/0010.png","5712":"keymap_rp/04/001.png","5713":"keymap_rp/04/002.png","5714":"keymap_rp/04/003.png","5715":"keymap_rp/04/004.png","5716":"keymap_rp/04/005.png","5717":"keymap_rp/04/006.png","5718":"keymap_rp/04/007.png","5719":"keymap_rp/04/008.png","5720":"keymap_rp/04/009.png","5721":"keymap_rp/04/010.png","5728":"keymap_rp/05/001.png","5729":"keymap_rp/05/002.png","5730":"keymap_rp/05/003.png","5731":"keymap_rp/05/004.png","5732":"keymap_rp/05/005.png","5733":"keymap_rp/05/006.png","5734":"keymap_rp/05/007.png","5735":"keymap_rp/05/008.png","5736":"keymap_rp/05/009.png","5737":"keymap_rp/05/010.png","5744":"keymap_rp/06/001.png","5745":"keymap_rp/06/002.png","5746":"keymap_rp/06/003.png","5747":"keymap_rp/06/004.png","5748":"keymap_rp/06/005.png","5749":"keymap_rp/06/006.png","5750":"keymap_rp/06/007.png","5751":"keymap_rp/06/008.png","5752":"keymap_rp/06/009.png","5753":"keymap_rp/06/010.png","5760":"keymap_rp/07/001.png","5761":"keymap_rp/07/002.png","5762":"keymap_rp/07/003.png","5763":"keymap_rp/07/004.png","5764":"keymap_rp/07/005.png","5765":"keymap_rp/07/006.png","5766":"keymap_rp/07/007.png","5767":"keymap_rp/07/008.png","5768":"keymap_rp/07/009.png","5769":"keymap_rp/07/010.png","5776":"keymap_rp/08/001.png","5777":"keymap_rp/08/002.png","5778":"keymap_rp/08/003.png","5779":"keymap_rp/08/004.png","5780":"keymap_rp/08/005.png","5781":"keymap_rp/08/006.png","5782":"keymap_rp/08/007.png","5783":"keymap_rp/08/008.png","5784":"keymap_rp/08/009.png","5785":"keymap_rp/08/010.png","5792":"keymap_rp/09/001.png","5793":"keymap_rp/09/002.png","5794":"keymap_rp/09/003.png","5795":"keymap_rp/09/004.png","5796":"keymap_rp/09/005.png","5797":"keymap_rp/09/006.png","5798":"keymap_rp/09/007.png","5799":"keymap_rp/09/008.png","5800":"keymap_rp/09/009.png","5801":"keymap_rp/09/010.png","5808":"keymap_rp/10/001.png","5809":"keymap_rp/10/002.png","5810":"keymap_rp/10/003.png","5811":"keymap_rp/10/004.png","5812":"keymap_rp/10/005.png","5813":"keymap_rp/10/006.png","5814":"keymap_rp/10/007.png","5815":"keymap_rp/10/008.png","5816":"keymap_rp/10/009.png","5817":"keymap_rp/10/010.png","5824":"keymap_rp/11/001.png","5825":"keymap_rp/11/002.png","5826":"keymap_rp/11/003.png","5827":"keymap_rp/11/004.png","5828":"keymap_rp/11/005.png","5829":"keymap_rp/11/006.png","5830":"keymap_rp/11/007.png","5831":"keymap_rp/11/008.png","5832":"keymap_rp/11/009.png","5833":"keymap_rp/11/010.png","5840":"keymap_rp/12/001.png","5841":"keymap_rp/12/002.png","5842":"keymap_rp/12/003.png","5843":"keymap_rp/12/004.png","5844":"keymap_rp/12/005.png","5845":"keymap_rp/12/006.png","5846":"keymap_rp/12/007.png","5847":"keymap_rp/12/008.png","5848":"keymap_rp/12/009.png","5849":"keymap_rp/12/010.png","5856":"keymap_rp/13/001.png","5857":"keymap_rp/13/002.png","5858":"keymap_rp/13/003.png","5859":"keymap_rp/13/004.png","5860":"keymap_rp/13/005.png","5861":"keymap_rp/13/006.png","5862":"keymap_rp/13/007.png","5863":"keymap_rp/13/008.png","5864":"keymap_rp/13/009.png","5865":"keymap_rp/13/010.png","5872":"keymap_rp/14/001.png","5873":"keymap_rp/14/002.png","5874":"keymap_rp/14/003.png","5875":"keymap_rp/14/004.png","5876":"keymap_rp/14/005.png","5877":"keymap_rp/14/006.png","5878":"keymap_rp/14/007.png","5879":"keymap_rp/14/008.png","5880":"keymap_rp/14/009.png","5881":"keymap_rp/14/010.png","5888":"keymap_rp/15/001.png","5889":"keymap_rp/15/002.png","5890":"keymap_rp/15/003.png","5891":"keymap_rp/15/004.png","5892":"keymap_rp/15/005.png","5893":"keymap_rp/15/006.png","5894":"keymap_rp/15/007.png","5895":"keymap_rp/15/008.png","5896":"keymap_rp/15/009.png","5897":"keymap_rp/15/010.png","5904":"keymap_rp/16/001.png","5905":"keymap_rp/16/002.png","5906":"keymap_rp/16/003.png","5907":"keymap_rp/16/004.png","5908":"keymap_rp/16/005.png","5909":"keymap_rp/16/006.png","5910":"keymap_rp/16/007.png","5911":"keymap_rp/16/008.png","5912":"keymap_rp/16/009.png","5913":"keymap_rp/16/010.png","5920":"keymap_rp/17/001.png","5921":"keymap_rp/17/002.png","5922":"keymap_rp/17/003.png","5923":"keymap_rp/17/004.png","5924":"keymap_rp/17/005.png","5925":"keymap_rp/17/006.png","5926":"keymap_rp/17/007.png","5927":"keymap_rp/17/008.png","5928":"keymap_rp/17/009.png","5929":"keymap_rp/17/010.png","5936":"keymap_rp/18/001.png","5937":"keymap_rp/18/002.png","5938":"keymap_rp/18/003.png","5939":"keymap_rp/18/004.png","5940":"keymap_rp/18/005.png","5941":"keymap_rp/18/006.png","5942":"keymap_rp/18/007.png","5943":"keymap_rp/18/008.png","5944":"keymap_rp/18/009.png","5945":"keymap_rp/18/010.png","5952":"keymap_rp/19/001.png","5953":"keymap_rp/19/002.png","5954":"keymap_rp/19/003.png","5955":"keymap_rp/19/004.png","5956":"keymap_rp/19/005.png","5957":"keymap_rp/19/006.png","5958":"keymap_rp/19/007.png","5959":"keymap_rp/19/008.png","5960":"keymap_rp/19/009.png","5961":"keymap_rp/19/010.png","5968":"keymap_rp/20/001.png","5969":"keymap_rp/20/002.png","5970":"keymap_rp/20/003.png","5971":"keymap_rp/20/004.png","5972":"keymap_rp/20/005.png","5973":"keymap_rp/20/006.png","5974":"keymap_rp/20/007.png","5975":"keymap_rp/20/008.png","5976":"keymap_rp/20/009.png","5977":"keymap_rp/20/010.png","5984":"keymap_rp/21/001.png","5985":"keymap_rp/21/002.png","5986":"keymap_rp/21/003.png","5987":"keymap_rp/21/004.png","5988":"keymap_rp/21/005.png","5989":"keymap_rp/21/006.png","5990":"keymap_rp/21/007.png","5991":"keymap_rp/21/008.png","5992":"keymap_rp/21/009.png","5993":"keymap_rp/21/010.png","6000":"keymap_rp/22/001.png","6001":"keymap_rp/22/002.png","6002":"keymap_rp/22/003.png","6003":"keymap_rp/22/004.png","6004":"keymap_rp/22/005.png","6005":"keymap_rp/22/006.png","6006":"keymap_rp/22/007.png","6007":"keymap_rp/22/008.png","6008":"keymap_rp/22/009.png","6009":"keymap_rp/22/010.png","6016":"keymap_rp/23/001.png","6017":"keymap_rp/23/002.png","6018":"keymap_rp/23/003.png","6019":"keymap_rp/23/004.png","6020":"keymap_rp/23/005.png","6021":"keymap_rp/23/006.png","6022":"keymap_rp/23/007.png","6023":"keymap_rp/23/008.png","6024":"keymap_rp/23/009.png","6025":"keymap_rp/23/010.png","6032":"keymap_rp/24/001.png","6033":"keymap_rp/24/002.png","6034":"keymap_rp/24/003.png","6035":"keymap_rp/24/004.png","6036":"keymap_rp/24/005.png","6037":"keymap_rp/24/006.png","6038":"keymap_rp/24/007.png","6039":"keymap_rp/24/008.png","6040":"keymap_rp/24/009.png","6041":"keymap_rp/24/010.png","6048":"keymap_rp/25/001.png","6049":"keymap_rp/25/002.png","6050":"keymap_rp/25/003.png","6051":"keymap_rp/25/004.png","6052":"keymap_rp/25/005.png","6053":"keymap_rp/25/006.png","6054":"keymap_rp/25/007.png","6055":"keymap_rp/25/008.png","6056":"keymap_rp/25/009.png","6057":"keymap_rp/25/010.png","6064":"keymap_rp/26/001.png","6065":"keymap_rp/26/002.png","6066":"keymap_rp/26/003.png","6067":"keymap_rp/26/004.png","6068":"keymap_rp/26/005.png","6069":"keymap_rp/26/006.png","6070":"keymap_rp/26/007.png","6071":"keymap_rp/26/008.png","6072":"keymap_rp/26/009.png","6073":"keymap_rp/26/010.png","6080":"keymap_rp/27/001.png","6081":"keymap_rp/27/002.png","6082":"keymap_rp/27/003.png","6083":"keymap_rp/27/004.png","6084":"keymap_rp/27/005.png","6085":"keymap_rp/27/006.png","6086":"keymap_rp/27/007.png","6087":"keymap_rp/27/008.png","6088":"keymap_rp/27/009.png","6089":"keymap_rp/27/010.png","6096":"keymap_rp/28/001.png","6097":"keymap_rp/28/002.png","6098":"keymap_rp/28/003.png","6099":"keymap_rp/28/004.png","6100":"keymap_rp/28/005.png","6101":"keymap_rp/28/006.png","6102":"keymap_rp/28/007.png","6103":"keymap_rp/28/008.png","6104":"keymap_rp/28/009.png","6105":"keymap_rp/28/010.png","6112":"keymap_rp/29/001.png","6113":"keymap_rp/29/002.png","6114":"keymap_rp/29/003.png","6115":"keymap_rp/29/004.png","6116":"keymap_rp/29/005.png","6117":"keymap_rp/29/006.png","6118":"keymap_rp/29/007.png","6119":"keymap_rp/29/008.png","6120":"keymap_rp/29/009.png","6121":"keymap_rp/29/010.png","6128":"keymap_rp/30/001.png","6129":"keymap_rp/30/002.png","6130":"keymap_rp/30/003.png","6131":"keymap_rp/30/004.png","6132":"keymap_rp/30/005.png","6133":"keymap_rp/30/006.png","6134":"keymap_rp/30/007.png","6135":"keymap_rp/30/008.png","6136":"keymap_rp/30/009.png","6137":"keymap_rp/30/010.png"};

let _cachedKeys = null;
function loadUserSuppliedPkgKeys() {
  let fakeJwk = null;
  let dk3Jwk = null;

  if (process.env.AZMEUS_PKG_FAKE_KEY) {
    try { fakeJwk = JSON.parse(process.env.AZMEUS_PKG_FAKE_KEY); } catch {}
  }
  if (process.env.AZMEUS_PKG_DK3_KEY) {
    try { dk3Jwk = JSON.parse(process.env.AZMEUS_PKG_DK3_KEY); } catch {}
  }

  if (!fakeJwk || !dk3Jwk) {
    const localKeysPath = path.join(__dirname, '..', 'pkg_keys.json');
    if (fs.existsSync(localKeysPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(localKeysPath, 'utf8'));
        if (!fakeJwk && parsed.fakeKeyJwk) fakeJwk = parsed.fakeKeyJwk;
        if (!dk3Jwk && parsed.dk3KeyJwk) dk3Jwk = parsed.dk3KeyJwk;
      } catch {}
    }
  }

  return { fakeJwk, dk3Jwk };
}

function getRsaKeys() {
  if (!_cachedKeys) {
    const { fakeJwk, dk3Jwk } = loadUserSuppliedPkgKeys();
    if (!fakeJwk && !dk3Jwk) {
      throw new Error(
        'AZMEUS does not bundle cryptographic decryption keys. Provide your own homebrew/user keys via pkg_keys.json or AZMEUS_PKG_FAKE_KEY / AZMEUS_PKG_DK3_KEY.'
      );
    }
    _cachedKeys = {
      fake: fakeJwk ? crypto.createPrivateKey({ key: fakeJwk, format: 'jwk' }) : null,
      dk3: dk3Jwk ? crypto.createPrivateKey({ key: dk3Jwk, format: 'jwk' }) : null
    };
  }
  return _cachedKeys;
}

function rsa2048Decrypt(ciphertext256, isDk3) {
  const keys = getRsaKeys();
  const key = isDk3 ? keys.dk3 : keys.fake;
  if (!key) {
    throw new Error(
      `Missing user-supplied ${isDk3 ? 'dk3KeyJwk' : 'fakeKeyJwk'} key. AZMEUS does not bundle decryption keys.`
    );
  }
  const plain = crypto.privateDecrypt(
    { key, padding: crypto.constants.RSA_PKCS1_PADDING },
    ciphertext256
  );
  return plain.subarray(0, 32);
}

function ivKeyHash256(entryRaw32, dk3) {
  const input = Buffer.concat([entryRaw32, dk3]);
  return crypto.createHash('sha256').update(input).digest();
}

function aes128CbcDecryptNoPad(ivKey32, ciphertext) {
  const iv = ivKey32.subarray(0, 16);
  const key = ivKey32.subarray(16, 32);
  const alignedLen = ciphertext.length - (ciphertext.length % 16);
  if (alignedLen === 0) return Buffer.from(ciphertext);
  const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
  decipher.setAutoPadding(false);
  const decHead = Buffer.concat([decipher.update(ciphertext.subarray(0, alignedLen)), decipher.final()]);
  if (alignedLen < ciphertext.length) {
    return Buffer.concat([decHead, ciphertext.subarray(alignedLen)]);
  }
  return decHead;
}

function safeResolveInside(baseDir, relOrAbs) {
  const baseResolved = path.resolve(baseDir);
  const candidate = path.isAbsolute(relOrAbs) ? path.resolve(relOrAbs) : path.resolve(baseResolved, relOrAbs);
  if (candidate !== baseResolved && !candidate.startsWith(baseResolved + path.sep)) {
    throw new Error(`Caminho inseguro fora da pasta destino: ${relOrAbs}`);
  }
  return candidate;
}

function pfsGenCryptoKey(ekpfs32, seed16) {
  const d = Buffer.alloc(20);
  d.writeUInt32LE(1, 0);
  seed16.copy(d, 4, 0, 16);
  const digest = crypto.createHmac('sha256', ekpfs32).update(d).digest();
  return {
    tweakKey: digest.subarray(0, 16),
    dataKey: digest.subarray(16, 32)
  };
}

function decryptPFS(dataKey16, tweakKey16, srcBuf, startSector = 0n) {
  const fullLen = srcBuf.length - (srcBuf.length % 0x1000);
  const dst = Buffer.allocUnsafe(srcBuf.length);
  if (fullLen < srcBuf.length) srcBuf.copy(dst, fullLen, fullLen);
  const combinedKey = Buffer.concat([dataKey16, tweakKey16]);
  const iv = Buffer.alloc(16);
  for (let off = 0; off < fullLen; off += 0x1000) {
    const sector = startSector + BigInt(off / 0x1000);
    iv.writeBigUInt64LE(sector, 0);
    const dec = crypto.createDecipheriv('aes-128-xts', combinedKey, iv);
    const chunk = dec.update(srcBuf.subarray(off, off + 0x1000));
    chunk.copy(dst, off);
  }
  return dst;
}

function parsePsf(psfBuf) {
  const out = {};
  if (!Buffer.isBuffer(psfBuf) || psfBuf.length < 0x14) return out;
  if (psfBuf.readUInt32BE(0) !== PSF_MAGIC) return out;
  const keyTableOffset = psfBuf.readUInt32LE(8);
  const dataTableOffset = psfBuf.readUInt32LE(12);
  const count = psfBuf.readUInt32LE(16);
  for (let i = 0; i < count; i++) {
    const off = 0x14 + i * 0x10;
    if (off + 0x10 > psfBuf.length) break;
    const keyOffset = psfBuf.readUInt16LE(off);
    const fmt = psfBuf.readUInt16BE(off + 2);
    const paramLen = psfBuf.readUInt32LE(off + 4);
    const dataOffset = psfBuf.readUInt32LE(off + 12);

    const kStart = keyTableOffset + keyOffset;
    if (kStart >= psfBuf.length) continue;
    let kEnd = kStart;
    while (kEnd < psfBuf.length && psfBuf[kEnd] !== 0) kEnd++;
    const key = psfBuf.subarray(kStart, kEnd).toString('utf8');

    const dStart = dataTableOffset + dataOffset;
    if (dStart + paramLen > psfBuf.length) continue;
    if (fmt === 0x0204) {
      let val = psfBuf.subarray(dStart, dStart + paramLen).toString('utf8');
      const nul = val.indexOf('\0');
      if (nul !== -1) val = val.slice(0, nul);
      out[key] = val;
    } else if (fmt === 0x0404 && paramLen >= 4) {
      out[key] = psfBuf.readInt32LE(dStart);
    } else {
      out[key] = psfBuf.subarray(dStart, dStart + paramLen);
    }
  }
  return out;
}

function readPkgHeader(hdrBuf) {
  if (hdrBuf.length < 0x440) {
    throw new Error('Ficheiro demasiado pequeno para ser um PKG PS4 válido.');
  }
  const magic = hdrBuf.readUInt32BE(0x00);
  if (magic !== PKG_MAGIC) {
    throw new Error('Ficheiro inválido: assinatura CNT (.pkg PS4) não encontrada.');
  }
  const contentId = hdrBuf.subarray(0x40, 0x64).toString('ascii').replace(/\0+$/g, '');
  const titleId = hdrBuf.subarray(0x47, 0x50).toString('ascii').replace(/\0+$/g, '');
  const contentFlagsVal = hdrBuf.readUInt32BE(0x78);
  const flags = [];
  for (const [bit, label] of PKG_CONTENT_FLAGS) {
    if ((contentFlagsVal & bit) !== 0) flags.push(label);
  }
  return {
    magic,
    pkgType: hdrBuf.readUInt32BE(0x04),
    fileCount: hdrBuf.readUInt32BE(0x0C),
    tableEntryCount: hdrBuf.readUInt32BE(0x10),
    tableEntryOffset: hdrBuf.readUInt32BE(0x18),
    bodyOffset: hdrBuf.readBigUInt64BE(0x20),
    bodySize: hdrBuf.readBigUInt64BE(0x28),
    contentOffset: hdrBuf.readBigUInt64BE(0x30),
    contentSize: hdrBuf.readBigUInt64BE(0x38),
    contentId,
    titleId,
    drmType: hdrBuf.readUInt32BE(0x70),
    contentType: hdrBuf.readUInt32BE(0x74),
    contentFlags: contentFlagsVal,
    flags,
    pfsImageCount: hdrBuf.readUInt32BE(0x404),
    pfsImageFlags: hdrBuf.readBigUInt64BE(0x408),
    pfsImageOffset: hdrBuf.readBigUInt64BE(0x410),
    pfsImageSize: hdrBuf.readBigUInt64BE(0x418),
    pkgSize: hdrBuf.readBigUInt64BE(0x430),
    pfsCacheSize: hdrBuf.readUInt32BE(0x43C)
  };
}

function readPkgEntries(tableBuf, count) {
  const entries = [];
  for (let i = 0; i < count; i++) {
    const off = i * 32;
    if (off + 32 > tableBuf.length) break;
    const raw = Buffer.from(tableBuf.subarray(off, off + 32));
    entries.push({
      raw,
      id: raw.readUInt32BE(0),
      filenameOffset: raw.readUInt32BE(4),
      flags1: raw.readUInt32BE(8),
      flags2: raw.readUInt32BE(12),
      offset: raw.readUInt32BE(16),
      size: raw.readUInt32BE(20)
    });
  }
  return entries;
}

function findPfscOffset(pfsDecrypted) {
  for (let i = 0x20000; i + 4 <= pfsDecrypted.length; i += 0x10000) {
    if (pfsDecrypted.readUInt32LE(i) === PFSC_MAGIC) {
      return i;
    }
  }
  return -1;
}

function yieldTick() {
  return new Promise(resolve => setImmediate(resolve));
}

async function inspectPkg(pkgPath) {
  if (!pkgPath || !fs.existsSync(pkgPath)) {
    throw new Error('Ficheiro .PKG não encontrado no caminho indicado.');
  }
  const st = await fsp.stat(pkgPath);
  const fh = await fsp.open(pkgPath, 'r');
  try {
    const hdrBuf = Buffer.alloc(0x440);
    await fh.read(hdrBuf, 0, 0x440, 0);
    const hdr = readPkgHeader(hdrBuf);

    const tableLen = hdr.tableEntryCount * 32;
    const tableBuf = Buffer.alloc(tableLen);
    if (tableLen > 0) {
      await fh.read(tableBuf, 0, tableLen, hdr.tableEntryOffset);
    }
    const entries = readPkgEntries(tableBuf, hdr.tableEntryCount);

    let psfData = {};
    const sfoEntry = entries.find(e => PKG_ENTRY_NAMES[e.id] === 'param.sfo');
    if (sfoEntry && sfoEntry.size > 0 && sfoEntry.size < 4 * 1024 * 1024) {
      const sfoBuf = Buffer.alloc(sfoEntry.size);
      await fh.read(sfoBuf, 0, sfoEntry.size, sfoEntry.offset);
      psfData = parsePsf(sfoBuf);
    }

    return {
      fileName: path.basename(pkgPath),
      fileSize: st.size,
      pkgSize: Number(hdr.pkgSize),
      titleId: psfData.TITLE_ID || hdr.titleId || 'UNKNOWN',
      title: psfData.TITLE || hdr.contentId || path.basename(pkgPath, '.pkg'),
      contentId: psfData.CONTENT_ID || hdr.contentId,
      version: psfData.VERSION || psfData.APP_VER || '01.00',
      category: psfData.CATEGORY || '',
      flags: hdr.flags,
      entryCount: entries.length,
      hasPfs: hdr.pfsCacheSize > 0 && hdr.pfsImageSize > 0n
    };
  } finally {
    await fh.close();
  }
}

async function extractPkg(pkgPath, outputDir, onProgress = null) {
  if (!pkgPath || !fs.existsSync(pkgPath)) {
    throw new Error('Ficheiro .PKG não encontrado.');
  }
  const emit = (info) => {
    if (typeof onProgress === 'function') {
      try { onProgress(info); } catch {}
    }
  };

  const st = await fsp.stat(pkgPath);
  const fh = await fsp.open(pkgPath, 'r');
  try {
    emit({ phase: 'header', progress: 2, message: 'A ler cabeçalho do PKG...' });
    const hdrBuf = Buffer.alloc(0x440);
    await fh.read(hdrBuf, 0, 0x440, 0);
    const hdr = readPkgHeader(hdrBuf);

    if (Number(hdr.pkgSize) > st.size) {
      throw new Error('Ficheiro .PKG truncado ou incompleto no disco.');
    }
    if ((hdr.contentOffset + hdr.contentSize) > hdr.pkgSize) {
      throw new Error('Tamanho do conteúdo excede o tamanho declarado do .PKG.');
    }

    const tableLen = hdr.tableEntryCount * 32;
    const tableBuf = Buffer.alloc(tableLen);
    await fh.read(tableBuf, 0, tableLen, hdr.tableEntryOffset);
    const entries = readPkgEntries(tableBuf, hdr.tableEntryCount);

    // Pre-read SFO titleId for clean folder structure
    let titleId = hdr.titleId || 'PKG_UNPACKED';
    let sfoTitle = hdr.contentId || titleId;
    const sfoEntry = entries.find(e => PKG_ENTRY_NAMES[e.id] === 'param.sfo');
    if (sfoEntry && sfoEntry.size > 0 && sfoEntry.size < 4 * 1024 * 1024) {
      const sfoBuf = Buffer.alloc(sfoEntry.size);
      await fh.read(sfoBuf, 0, sfoEntry.size, sfoEntry.offset);
      const psf = parsePsf(sfoBuf);
      if (psf.TITLE_ID) titleId = String(psf.TITLE_ID).trim();
      if (psf.TITLE) sfoTitle = String(psf.TITLE).trim();
    }

    const folderSlug = hdr.flags.includes('CUMULATIVE_PATCH') || hdr.flags.includes('FIRST_PATCH') || hdr.flags.includes('SUBSEQUENT_PATCH')
      ? `${titleId}-patch`
      : titleId;
    const extractPath = path.join(outputDir, folderSlug);
    await fsp.mkdir(path.join(extractPath, 'sce_sys'), { recursive: true });

    // Pass 1: Extract DK3 & EKPFS keys (entries 0x10 and 0x20)
    emit({ phase: 'keys', progress: 6, message: 'A extrair chaves criptográficas do PKG...' });
    let dk3 = Buffer.alloc(32);
    let ekpfsKey = Buffer.alloc(32);

    const keyEntry = entries.find(e => e.id === 0x10);
    if (keyEntry) {
      // seed_digest(32) + digest1[7](7*32=224) + key1[0..3]
      const key1Offset = keyEntry.offset + 32 + (7 * 32) + (3 * 256);
      const key1_3 = Buffer.alloc(256);
      await fh.read(key1_3, 0, 256, key1Offset);
      try {
        dk3 = rsa2048Decrypt(key1_3, true);
      } catch (e) {
        throw new Error(`Não foi possível desencriptar ENTRY_KEYS (apenas fPKG / Fake PKGs são suportados diretamente): ${e.message}`);
      }
    }

    const imgEntry = entries.find(e => e.id === 0x20);
    if (imgEntry) {
      const imgKeyData = Buffer.alloc(256);
      await fh.read(imgKeyData, 0, 256, imgEntry.offset);
      const ivKey = ivKeyHash256(imgEntry.raw, dk3);
      const imgKey = aes128CbcDecryptNoPad(ivKey, imgKeyData);
      try {
        ekpfsKey = rsa2048Decrypt(imgKey, false);
      } catch (e) {
        throw new Error(`Não foi possível desencriptar IMAGE_KEY (apenas fPKG / Fake PKGs com FakeKeyset são suportados): ${e.message}`);
      }
    }

    // Pass 2: Extract sce_sys entries
    emit({ phase: 'sce_sys', progress: 12, message: 'A extrair metadados sce_sys...' });
    let sceCount = 0;
    for (const entry of entries) {
      const name = PKG_ENTRY_NAMES[entry.id] || '';
      const rawOutPath = name
        ? path.join(extractPath, 'sce_sys', ...name.split('/'))
        : path.join(extractPath, 'sce_sys', String(entry.id));
      const outPath = safeResolveInside(extractPath, rawOutPath);
      await fsp.mkdir(path.dirname(outPath), { recursive: true });
      if (entry.size > 0) {
        const data = Buffer.alloc(entry.size);
        await fh.read(data, 0, entry.size, entry.offset);
        let toWrite = data;
        if (entry.id === 0x400 || entry.id === 0x401 || entry.id === 0x402 || entry.id === 0x403) {
          const ivKey = ivKeyHash256(entry.raw, dk3);
          toWrite = aes128CbcDecryptNoPad(ivKey, data);
        }
        await fsp.writeFile(outPath, toWrite);
      } else {
        await fsp.writeFile(outPath, Buffer.alloc(0));
      }
      sceCount++;
    }

    // Pass 3: PFS decrypt & PFSC block map
    const cacheLen = hdr.pfsImageSize > 0n
      ? Math.min(Math.max(hdr.pfsCacheSize * 2, 0x40000), Number(hdr.pfsImageSize))
      : 0;
    if (cacheLen === 0 || hdr.pfsImageSize === 0n) {
      emit({ phase: 'done', progress: 100, extractedFiles: sceCount, totalFiles: sceCount, extractPath, message: 'Descompactação sce_sys concluída!' });
      return { success: true, extractPath, titleId, title: sfoTitle, extractedFiles: sceCount };
    }

    emit({ phase: 'pfs_header', progress: 18, message: 'A desencriptar imagem PFS (AES-128-XTS)...' });
    const seed = Buffer.alloc(16);
    await fh.read(seed, 0, 16, Number(hdr.pfsImageOffset + 0x370n));
    const { dataKey, tweakKey } = pfsGenCryptoKey(ekpfsKey, seed);

    const pfsEncrypted = Buffer.alloc(cacheLen);
    await fh.read(pfsEncrypted, 0, cacheLen, Number(hdr.pfsImageOffset));
    const pfsDecrypted = decryptPFS(dataKey, tweakKey, pfsEncrypted, 0n);

    const pfscOffset = findPfscOffset(pfsDecrypted);
    if (pfscOffset < 0) {
      throw new Error('Estrutura PFSC não encontrada na imagem PFS desencriptada (ficheiro pode estar encriptado com chave retail).');
    }
    const pfsc = pfsDecrypted.subarray(pfscOffset);
    const pfsChdr = {
      magic: pfsc.readUInt32LE(0x00),
      blockSz2: Number(pfsc.readBigUInt64LE(0x10)),
      blockOffsets: Number(pfsc.readBigUInt64LE(0x18)),
      dataLength: Number(pfsc.readBigUInt64LE(0x28))
    };
    const numBlocks = Math.floor(pfsChdr.dataLength / pfsChdr.blockSz2);
    const sectorMap = new Array(numBlocks + 1);
    for (let i = 0; i <= numBlocks; i++) {
      sectorMap[i] = pfsc.readBigUInt64LE(pfsChdr.blockOffsets + i * 8);
    }

    // Pass 4: Parse inodes and directory entries from PFSC metadata blocks
    let ndinode = 0;
    let ndinodeCounter = 0;
    let dinodeReached = false;
    let urootReached = false;
    const iNodeBuf = [];
    const extractPaths = new Map();
    const fsTable = [];
    let currentDir = extractPath;
    let entSize = 0;

    const readPfscBlockRaw = async (sectorOffBig, sectorSizeNum) => {
      const sectorOffsetNum = Number(sectorOffBig);
      if (sectorOffsetNum + sectorSizeNum <= pfsc.length) {
        return pfsc.subarray(sectorOffsetNum, sectorOffsetNum + sectorSizeNum);
      }
      const absPfsPos = sectorOffBig + BigInt(pfscOffset);
      const fileOffset = hdr.pfsImageOffset + absPfsPos;
      const currentSector = absPfsPos / 0x1000n;
      const sectorOffsetMask = absPfsPos & 0xFFFFFFFFFFFFF000n;
      const previousData = Number(absPfsPos - sectorOffsetMask);
      const alignedReadPos = Number(fileOffset) - previousData;
      const needBytes = Math.min(previousData + sectorSizeNum + 0x1000, st.size - alignedReadPos);
      const tmpBuf = Buffer.allocUnsafe(needBytes);
      await fh.read(tmpBuf, 0, needBytes, alignedReadPos);
      const pfsDec = decryptPFS(dataKey, tweakKey, tmpBuf, currentSector);
      return pfsDec.subarray(previousData, previousData + sectorSizeNum);
    };

    for (let i = 0; i < numBlocks; i++) {
      const sectorOffsetBig = sectorMap[i];
      const sectorSize = Number(sectorMap[i + 1] - sectorOffsetBig);
      const rawBlock = await readPfscBlockRaw(sectorOffsetBig, sectorSize);
      const decomp = sectorSize === 0x10000
        ? Buffer.from(rawBlock)
        : zlib.inflateSync(rawBlock);

      if (i === 0) {
        ndinode = decomp.readUInt32LE(0x30);
      }

      const occupiedBlocks = Math.ceil((ndinode * 0xA8) / 0x10000);
      if (i >= 1 && i <= occupiedBlocks) {
        for (let p = 0; p + 0xA8 <= decomp.length; p += 0xA8) {
          const mode = decomp.readUInt16LE(p);
          if (mode === 0) break;
          iNodeBuf.push({
            Mode: mode,
            Size: Number(decomp.readBigUInt64LE(p + 0x08)),
            Blocks: decomp.readUInt32LE(p + 0x60),
            loc: decomp.readUInt32LE(p + 0x64)
          });
        }
      }

      if (decomp.length >= 0x1F && decomp.subarray(0x10, 0x1F).toString('ascii') === 'flat_path_table') {
        urootReached = true;
      }
      if (urootReached) {
        let j = 0;
        while (j + 16 <= 0x10000 && j + 16 <= decomp.length) {
          const ino = decomp.readInt32LE(j);
          entSize = decomp.readInt32LE(j + 12);
          if (ino !== 0) {
            ndinodeCounter++;
          } else {
            extractPaths.set(ndinodeCounter, extractPath);
            urootReached = false;
            break;
          }
          if (!entSize || entSize <= 0) break;
          j += entSize;
        }
      }

      if (decomp.length >= 0x2A && decomp[0x10] === 0x2E && decomp.subarray(0x28, 0x2A).toString('ascii') === '..') {
        dinodeReached = true;
      }

      let endReached = false;
      if (dinodeReached) {
        let j = 0;
        while (j + 16 <= 0x10000 && j + 16 <= decomp.length) {
          const ino = decomp.readInt32LE(j);
          if (ino === 0) break;
          const type = decomp.readInt32LE(j + 4);
          const namelen = decomp.readInt32LE(j + 8);
          entSize = decomp.readInt32LE(j + 12);
          const name = decomp.subarray(j + 16, j + 16 + namelen).toString('utf8');

          const entryObj = { name, inode: ino, type };
          fsTable.push(entryObj);
          if (type === PFS_CURRENT_DIR) {
            currentDir = extractPaths.get(ino) || extractPath;
          }
          let fullTarget = currentDir;
          if (type !== PFS_CURRENT_DIR && name !== '.' && name !== '..') {
            fullTarget = safeResolveInside(extractPath, path.join(currentDir, name));
          } else if (name === '.' || name === '..') {
            fullTarget = currentDir;
          }
          extractPaths.set(ino, fullTarget);

          if (type === PFS_FILE || type === PFS_DIR) {
            if (type === PFS_DIR) {
              await fsp.mkdir(fullTarget, { recursive: true });
            }
            ndinodeCounter++;
            if ((ndinodeCounter + 1) === ndinode) {
              endReached = true;
            }
          }
          if (!entSize || entSize <= 0) break;
          j += entSize;
        }
        if (endReached) break;
      }
      if (i % 8 === 0) await yieldTick();
    }

    // Pass 5: Extract PFS files streaming block-by-block
    const fileEntries = fsTable.filter(e => e.type === PFS_FILE);
    const totalFiles = fileEntries.length;
    const pfscBufSize = 0x11000;
    const readBuf = Buffer.allocUnsafe(pfscBufSize);

    let extracted = 0;
    for (const fe of fileEntries) {
      const node = iNodeBuf[fe.inode];
      const outFilePath = extractPaths.get(fe.inode);
      if (!node || !outFilePath) continue;

      await fsp.mkdir(path.dirname(outFilePath), { recursive: true });
      const outFh = await fsp.open(outFilePath, 'w');
      try {
        let sizeDecompressed = 0;
        const nblocks = node.Blocks;
        const bsize = node.Size;
        const sectorLoc = node.loc;

        for (let j = 0; j < nblocks; j++) {
          const sectorOffset = sectorMap[sectorLoc + j];
          const sectorSize = Number(sectorMap[sectorLoc + j + 1] - sectorOffset);
          const absPfsPos = sectorOffset + BigInt(pfscOffset);
          const fileOffset = hdr.pfsImageOffset + absPfsPos;
          const currentSector = absPfsPos / 0x1000n;
          const sectorOffsetMask = absPfsPos & 0xFFFFFFFFFFFFF000n;
          const previousData = Number(absPfsPos - sectorOffsetMask);
          const alignedReadPos = Number(fileOffset) - previousData;

          const toRead = Math.min(pfscBufSize, st.size - alignedReadPos);
          if (toRead > 0) {
            await fh.read(readBuf, 0, toRead, alignedReadPos);
          }
          const sliceRead = toRead < pfscBufSize ? readBuf.subarray(0, toRead) : readBuf;
          const pfsDec = decryptPFS(dataKey, tweakKey, sliceRead, currentSector);
          const compChunk = pfsDec.subarray(previousData, previousData + sectorSize);
          const decompBlock = sectorSize === 0x10000
            ? compChunk
            : zlib.inflateSync(compChunk);

          sizeDecompressed += 0x10000;
          if (j < nblocks - 1) {
            await outFh.write(decompBlock, 0, decompBlock.length);
          } else {
            const writeSize = Math.max(0, decompBlock.length - (sizeDecompressed - bsize));
            if (writeSize > 0) {
              await outFh.write(decompBlock, 0, writeSize);
            }
          }
          if (j % 32 === 0) await yieldTick();
        }
      } finally {
        await outFh.close();
      }

      extracted++;
      const pct = 20 + Math.round((extracted / Math.max(1, totalFiles)) * 79);
      emit({
        phase: 'extract',
        progress: Math.min(99, pct),
        extractedFiles: extracted,
        totalFiles,
        currentFile: fe.name,
        message: `A descompactar (${extracted}/${totalFiles}): ${fe.name}`
      });
      await yieldTick();
    }

    emit({
      phase: 'done',
      progress: 100,
      extractedFiles: extracted,
      totalFiles,
      extractPath,
      message: `Concluído! ${extracted} ficheiro(s) descompactado(s) em ${folderSlug}`
    });
    return {
      success: true,
      extractPath,
      titleId,
      title: sfoTitle,
      extractedFiles: extracted,
      totalFiles
    };
  } finally {
    await fh.close();
  }
}

module.exports = {
  inspectPkg,
  extractPkg,
  parsePsf,
  decryptPFS,
  pfsGenCryptoKey,
  rsa2048Decrypt,
  readPkgHeader
};
